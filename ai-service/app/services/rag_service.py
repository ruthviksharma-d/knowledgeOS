from langchain_anthropic import ChatAnthropic
from langchain_openai import ChatOpenAI
from langchain.schema import HumanMessage, SystemMessage, AIMessage
from rank_bm25 import BM25Okapi
from app.core.config import get_settings
from app.core.logging import logger
from app.services.vector_store import VectorStoreService
from typing import List, Dict, Any, Optional
import re


SYSTEM_PROMPT = """You are KnowledgeOS, an enterprise AI assistant that answers questions based exclusively on the provided knowledge base context.

Rules:
1. Answer ONLY using the provided context. Do not use your training data.
2. If the context does not contain enough information, say so clearly.
3. Always cite your sources using [1], [2], etc. format.
4. Be concise, accurate, and professional.
5. If asked a question unrelated to the knowledge base, politely redirect the user.

Context:
{context}
"""


class RAGService:
    def __init__(self, vector_store: VectorStoreService):
        self.vector_store = vector_store
        self.settings = get_settings()
        self._llm = None

    @property
    def llm(self):
        if self._llm is None:
            if self.settings.llm_provider == "anthropic" and self.settings.anthropic_api_key:
                self._llm = ChatAnthropic(
                    model=self.settings.llm_model,
                    anthropic_api_key=self.settings.anthropic_api_key,
                    max_tokens=self.settings.max_tokens,
                    temperature=self.settings.temperature,
                )
            elif self.settings.openai_api_key:
                self._llm = ChatOpenAI(
                    model="gpt-4o-mini",
                    openai_api_key=self.settings.openai_api_key,
                    max_tokens=self.settings.max_tokens,
                    temperature=self.settings.temperature,
                )
            else:
                raise RuntimeError("No LLM API key configured. Set ANTHROPIC_API_KEY or OPENAI_API_KEY.")
        return self._llm

    def query(
        self,
        user_query: str,
        history: List[Dict[str, str]] = None,
        top_k: int = 5,
    ) -> Dict[str, Any]:
        # 1. Retrieve candidates from vector store
        candidates = self.vector_store.search(user_query, top_k=self.settings.retrieval_top_k)

        if not candidates:
            return {
                "answer": "I couldn't find any relevant information in the knowledge base to answer your question. Please ensure documents have been uploaded and processed.",
                "sources": [],
                "confidence": 0.0,
                "follow_up_questions": [],
            }

        # 2. BM25 re-ranking over retrieved candidates
        reranked = self._bm25_rerank(user_query, candidates, top_k)

        # 3. Build context
        context_parts = []
        for i, chunk in enumerate(reranked, 1):
            context_parts.append(f"[{i}] Source: {chunk['title']}\n{chunk['content']}")
        context = "\n\n---\n\n".join(context_parts)

        # 4. Build messages
        messages = [SystemMessage(content=SYSTEM_PROMPT.format(context=context))]

        if history:
            for msg in history[-6:]:  # last 3 turns
                if msg["role"] == "user":
                    messages.append(HumanMessage(content=msg["content"]))
                else:
                    messages.append(AIMessage(content=msg["content"]))

        messages.append(HumanMessage(content=user_query))

        # 5. Generate
        try:
            response = self.llm.invoke(messages)
            answer = response.content
        except Exception as e:
            logger.error("LLM generation failed", error=str(e))
            answer = "I encountered an error generating a response. Please try again."

        # 6. Confidence score (average of top chunk scores)
        confidence = sum(c["score"] for c in reranked) / len(reranked) if reranked else 0.0

        # 7. Follow-up questions
        follow_ups = self._generate_follow_ups(user_query, answer)

        return {
            "answer": answer,
            "sources": reranked,
            "confidence": round(confidence, 3),
            "follow_up_questions": follow_ups,
        }

    def _bm25_rerank(self, query: str, candidates: List[Dict], top_k: int) -> List[Dict]:
        if not candidates:
            return []

        tokenized_corpus = [c["content"].lower().split() for c in candidates]
        bm25 = BM25Okapi(tokenized_corpus)
        tokenized_query = query.lower().split()
        bm25_scores = bm25.get_scores(tokenized_query)

        # Normalize and combine with vector scores
        max_bm25 = max(bm25_scores) if max(bm25_scores) > 0 else 1
        scored = []
        for i, candidate in enumerate(candidates):
            combined = 0.6 * candidate["score"] + 0.4 * (bm25_scores[i] / max_bm25)
            scored.append({**candidate, "combined_score": combined})

        scored.sort(key=lambda x: x["combined_score"], reverse=True)
        return scored[:top_k]

    def _generate_follow_ups(self, query: str, answer: str) -> List[str]:
        # Simple heuristic-based follow-up suggestions
        keywords = re.findall(r'\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b', answer)
        unique_keywords = list(dict.fromkeys(keywords))[:3]

        suggestions = []
        for kw in unique_keywords:
            suggestions.append(f"Can you tell me more about {kw}?")

        if not suggestions:
            suggestions = [
                "Can you provide more details?",
                "Are there any related topics I should know about?",
            ]

        return suggestions[:3]

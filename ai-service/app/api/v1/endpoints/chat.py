from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from app.models.schemas import ChatQueryRequest, ChatQueryResponse, SourceDocument
from app.services.rag_service import RAGService
from app.services.vector_store import VectorStoreService
from app.core.logging import logger
import json

router = APIRouter()

_vector_store: VectorStoreService = None


def get_rag_service() -> RAGService:
    global _vector_store
    if _vector_store is None:
        _vector_store = VectorStoreService()
    return RAGService(_vector_store)


@router.post("/query", response_model=ChatQueryResponse)
async def chat_query(
    request: ChatQueryRequest,
    rag: RAGService = Depends(get_rag_service),
):
    logger.info("Chat query received", query=request.query[:100])

    history = [{"role": m.role, "content": m.content} for m in request.history]

    result = rag.query(
        user_query=request.query,
        history=history,
        top_k=request.top_k,
    )

    sources = [
        SourceDocument(
            document_id=s["document_id"],
            title=s.get("title", "Unknown"),
            chunk=s["content"][:300],
            score=s.get("combined_score", s.get("score", 0)),
            chunk_index=s.get("chunk_index", 0),
        )
        for s in result["sources"]
    ]

    return ChatQueryResponse(
        answer=result["answer"],
        sources=sources,
        confidence=result["confidence"],
        follow_up_questions=result["follow_up_questions"],
    )


@router.post("/stream")
async def chat_stream(
    request: ChatQueryRequest,
    rag: RAGService = Depends(get_rag_service),
):
    """Streaming chat endpoint — yields SSE tokens."""
    history = [{"role": m.role, "content": m.content} for m in request.history]

    async def generate():
        result = rag.query(user_query=request.query, history=history, top_k=request.top_k)
        # Simulate streaming by yielding chunks
        words = result["answer"].split(" ")
        for i, word in enumerate(words):
            chunk = word + (" " if i < len(words) - 1 else "")
            yield f"data: {json.dumps({'token': chunk})}\n\n"

        # Send final sources
        sources = [
            {
                "document_id": s["document_id"],
                "title": s.get("title", ""),
                "score": s.get("combined_score", s.get("score", 0)),
            }
            for s in result["sources"]
        ]
        yield f"data: {json.dumps({'done': True, 'sources': sources, 'confidence': result['confidence']})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")

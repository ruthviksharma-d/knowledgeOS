from qdrant_client import QdrantClient
from qdrant_client.models import (
    Distance, VectorParams, PointStruct,
    Filter, FieldCondition, MatchValue, SearchRequest
)
from sentence_transformers import SentenceTransformer
from app.core.config import get_settings
from app.core.logging import logger
from typing import List, Dict, Any
import uuid


class VectorStoreService:
    def __init__(self):
        settings = get_settings()
        self.client = QdrantClient(host=settings.qdrant_host, port=settings.qdrant_port)
        self.collection = settings.qdrant_collection
        self.embedding_model = SentenceTransformer(settings.embedding_model)
        self.dimension = settings.embedding_dimension
        self._ensure_collection()

    def _ensure_collection(self):
        existing = [c.name for c in self.client.get_collections().collections]
        if self.collection not in existing:
            self.client.create_collection(
                collection_name=self.collection,
                vectors_config=VectorParams(size=self.dimension, distance=Distance.COSINE),
            )
            logger.info("Created Qdrant collection", collection=self.collection)

    def embed(self, texts: List[str]) -> List[List[float]]:
        return self.embedding_model.encode(texts, normalize_embeddings=True).tolist()

    def upsert_chunks(self, document_id: str, chunks: List[Dict[str, Any]]) -> int:
        points = []
        for chunk in chunks:
            vector = self.embed([chunk["content"]])[0]
            points.append(PointStruct(
                id=str(uuid.uuid4()),
                vector=vector,
                payload={
                    "document_id": document_id,
                    "content": chunk["content"],
                    "chunk_index": chunk["chunk_index"],
                    "title": chunk.get("title", ""),
                    "token_count": chunk.get("token_count", 0),
                }
            ))

        self.client.upsert(collection_name=self.collection, points=points)
        return len(points)

    def search(self, query: str, top_k: int = 10, document_ids: List[str] = None) -> List[Dict[str, Any]]:
        query_vector = self.embed([query])[0]

        search_filter = None
        if document_ids:
            search_filter = Filter(
                must=[FieldCondition(key="document_id", match=MatchValue(any=document_ids))]
            )

        results = self.client.search(
            collection_name=self.collection,
            query_vector=query_vector,
            limit=top_k,
            query_filter=search_filter,
            with_payload=True,
        )

        return [
            {
                "document_id": r.payload["document_id"],
                "content": r.payload["content"],
                "chunk_index": r.payload["chunk_index"],
                "title": r.payload.get("title", ""),
                "score": r.score,
            }
            for r in results
        ]

    def delete_document(self, document_id: str):
        self.client.delete(
            collection_name=self.collection,
            points_selector=Filter(
                must=[FieldCondition(key="document_id", match=MatchValue(value=document_id))]
            ),
        )
        logger.info("Deleted vectors for document", document_id=document_id)

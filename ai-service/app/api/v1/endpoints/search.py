from fastapi import APIRouter, Query, Depends
from app.services.vector_store import VectorStoreService
from app.core.logging import logger
from pydantic import BaseModel
from typing import List, Optional

router = APIRouter()

_vector_store: VectorStoreService = None


def get_vector_store() -> VectorStoreService:
    global _vector_store
    if _vector_store is None:
        _vector_store = VectorStoreService()
    return _vector_store


class SearchResult(BaseModel):
    document_id: str
    title: str
    content: str
    score: float
    chunk_index: int


class SearchResponse(BaseModel):
    results: List[SearchResult]
    total: int
    query: str


@router.get("/semantic", response_model=SearchResponse)
async def semantic_search(
    q: str = Query(..., min_length=1, max_length=500),
    top_k: int = Query(default=10, ge=1, le=50),
    vector_store: VectorStoreService = Depends(get_vector_store),
):
    logger.info("Semantic search", query=q)
    results = vector_store.search(q, top_k=top_k)
    return SearchResponse(
        results=[
            SearchResult(
                document_id=r["document_id"],
                title=r.get("title", ""),
                content=r["content"][:500],
                score=r["score"],
                chunk_index=r.get("chunk_index", 0),
            )
            for r in results
        ],
        total=len(results),
        query=q,
    )

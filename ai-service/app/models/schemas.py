from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any


class ProcessDocumentRequest(BaseModel):
    document_id: str
    file_path: str
    mime_type: str
    title: str = ""


class ProcessDocumentResponse(BaseModel):
    success: bool
    document_id: str
    chunk_count: int = 0
    word_count: int = 0
    language: str = "en"
    metadata: Dict[str, Any] = {}
    error: Optional[str] = None


class MessageDto(BaseModel):
    role: str  # "user" | "assistant"
    content: str


class ChatQueryRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000)
    conversation_id: Optional[str] = None
    user_id: Optional[str] = None
    history: List[MessageDto] = []
    top_k: int = Field(default=5, ge=1, le=20)


class SourceDocument(BaseModel):
    document_id: str
    title: str
    chunk: str
    score: float
    chunk_index: int


class ChatQueryResponse(BaseModel):
    answer: str
    sources: List[SourceDocument] = []
    confidence: float = 0.0
    follow_up_questions: List[str] = []

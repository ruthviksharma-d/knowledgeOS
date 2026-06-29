from fastapi import APIRouter, HTTPException, Depends
from app.models.schemas import ProcessDocumentRequest, ProcessDocumentResponse
from app.services.document_processor import DocumentProcessor
from app.services.vector_store import VectorStoreService
from app.core.logging import logger
from functools import lru_cache
import os

router = APIRouter()


def get_processor() -> DocumentProcessor:
    return DocumentProcessor()


def get_vector_store() -> VectorStoreService:
    return VectorStoreService()


@router.post("/process", response_model=ProcessDocumentResponse)
async def process_document(
    request: ProcessDocumentRequest,
    processor: DocumentProcessor = Depends(get_processor),
    vector_store: VectorStoreService = Depends(get_vector_store),
):
    logger.info("Processing document", document_id=request.document_id, file=request.file_path)

    if not os.path.exists(request.file_path):
        raise HTTPException(status_code=404, detail=f"File not found: {request.file_path}")

    try:
        # Extract text
        raw_text = processor.extract_text(request.file_path, request.mime_type)
        clean_text = processor.clean_text(raw_text)

        if not clean_text:
            return ProcessDocumentResponse(
                success=False,
                document_id=request.document_id,
                error="Could not extract text from document",
            )

        # Detect language and word count
        language = processor.detect_language(clean_text)
        word_count = processor.count_words(clean_text)

        # Chunk
        chunks = processor.chunk_text(clean_text, title=request.title)
        if not chunks:
            return ProcessDocumentResponse(
                success=False,
                document_id=request.document_id,
                error="Document produced no chunks",
            )

        # Upsert to vector store
        # Delete old vectors first
        vector_store.delete_document(request.document_id)
        count = vector_store.upsert_chunks(request.document_id, chunks)

        logger.info("Document processed", document_id=request.document_id, chunks=count)

        return ProcessDocumentResponse(
            success=True,
            document_id=request.document_id,
            chunk_count=count,
            word_count=word_count,
            language=language,
            metadata={"char_count": len(clean_text)},
        )

    except Exception as e:
        logger.error("Document processing error", document_id=request.document_id, error=str(e))
        return ProcessDocumentResponse(
            success=False,
            document_id=request.document_id,
            error=str(e),
        )

import pdfplumber
import docx
from pptx import Presentation
from langdetect import detect
from app.core.config import get_settings
from app.core.logging import logger
from typing import List, Dict, Any, Optional
import re
import os


class DocumentProcessor:
    def __init__(self):
        self.settings = get_settings()

    def extract_text(self, file_path: str, mime_type: str) -> str:
        extractors = {
            "application/pdf": self._extract_pdf,
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document": self._extract_docx,
            "application/vnd.openxmlformats-officedocument.presentationml.presentation": self._extract_pptx,
            "text/plain": self._extract_text_file,
            "text/markdown": self._extract_text_file,
            "text/x-markdown": self._extract_text_file,
            "text/csv": self._extract_text_file,
            "text/html": self._extract_text_file,
        }
        extractor = extractors.get(mime_type, self._extract_text_file)
        try:
            return extractor(file_path)
        except Exception as e:
            logger.error("Text extraction failed", file=file_path, error=str(e))
            raise

    def _extract_pdf(self, path: str) -> str:
        pages = []
        with pdfplumber.open(path) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                if text:
                    pages.append(text)
        return "\n\n".join(pages)

    def _extract_docx(self, path: str) -> str:
        doc = docx.Document(path)
        return "\n".join(p.text for p in doc.paragraphs if p.text.strip())

    def _extract_pptx(self, path: str) -> str:
        prs = Presentation(path)
        slides = []
        for i, slide in enumerate(prs.slides, 1):
            texts = []
            for shape in slide.shapes:
                if hasattr(shape, "text") and shape.text.strip():
                    texts.append(shape.text)
            if texts:
                slides.append(f"[Slide {i}]\n" + "\n".join(texts))
        return "\n\n".join(slides)

    def _extract_text_file(self, path: str) -> str:
        with open(path, "r", encoding="utf-8", errors="replace") as f:
            return f.read()

    def clean_text(self, text: str) -> str:
        text = re.sub(r'\n{3,}', '\n\n', text)
        text = re.sub(r' {2,}', ' ', text)
        text = re.sub(r'\t', ' ', text)
        return text.strip()

    def detect_language(self, text: str) -> str:
        try:
            sample = text[:500]
            return detect(sample)
        except Exception:
            return "en"

    def chunk_text(self, text: str, title: str = "") -> List[Dict[str, Any]]:
        chunk_size = self.settings.chunk_size
        overlap = self.settings.chunk_overlap

        # Split on sentence boundaries first
        sentences = re.split(r'(?<=[.!?])\s+', text)

        chunks = []
        current_chunk = []
        current_tokens = 0
        chunk_index = 0

        for sentence in sentences:
            sentence_tokens = len(sentence.split())
            if current_tokens + sentence_tokens > chunk_size and current_chunk:
                chunk_text = " ".join(current_chunk)
                chunks.append({
                    "content": chunk_text,
                    "chunk_index": chunk_index,
                    "title": title,
                    "token_count": current_tokens,
                })
                chunk_index += 1

                # Overlap: keep last few sentences
                overlap_sentences = []
                overlap_count = 0
                for s in reversed(current_chunk):
                    if overlap_count + len(s.split()) <= overlap:
                        overlap_sentences.insert(0, s)
                        overlap_count += len(s.split())
                    else:
                        break
                current_chunk = overlap_sentences
                current_tokens = overlap_count

            current_chunk.append(sentence)
            current_tokens += sentence_tokens

        if current_chunk:
            chunks.append({
                "content": " ".join(current_chunk),
                "chunk_index": chunk_index,
                "title": title,
                "token_count": current_tokens,
            })

        return chunks

    def count_words(self, text: str) -> int:
        return len(text.split())

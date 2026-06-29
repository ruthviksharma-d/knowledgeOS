package com.knowledgeos.domain.document.service;

import com.knowledgeos.domain.document.entity.Document;
import com.knowledgeos.domain.document.entity.DocumentStatus;
import com.knowledgeos.domain.document.repository.DocumentRepository;
import com.knowledgeos.infrastructure.ai.AiServiceClient;
import com.knowledgeos.infrastructure.ai.dto.ProcessDocumentRequest;
import com.knowledgeos.infrastructure.ai.dto.ProcessDocumentResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

/**
 * Separate service bean so @Async is intercepted by the Spring proxy.
 * DocumentService cannot call its own @Async methods — they must be on a different bean.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DocumentProcessingService {

    private final DocumentRepository documentRepository;
    private final AiServiceClient aiServiceClient;

    @Value("${app.ai-service.enabled:false}")
    private boolean aiEnabled;

    @Async("documentProcessingExecutor")
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void process(UUID documentId, String absoluteFilePath, String mimeType, String title) {
        Document document = documentRepository.findById(documentId).orElse(null);
        if (document == null) {
            log.warn("Document {} not found for processing", documentId);
            return;
        }

        document.setStatus(DocumentStatus.PROCESSING);
        documentRepository.save(document);

        if (!aiEnabled) {
            log.info("AI service disabled — marking document {} as READY (no embeddings)", documentId);
            document.setStatus(DocumentStatus.READY);
            document.setChunkCount(0);
            document.setUpdatedAt(Instant.now());
            documentRepository.save(document);
            return;
        }

        try {
            ProcessDocumentRequest aiRequest = ProcessDocumentRequest.builder()
                    .documentId(documentId.toString())
                    .filePath(absoluteFilePath)
                    .mimeType(mimeType)
                    .title(title)
                    .build();

            ProcessDocumentResponse response = aiServiceClient.processDocument(aiRequest);

            if (response != null && response.isSuccess()) {
                document.setStatus(DocumentStatus.READY);
                document.setChunkCount(response.getChunkCount());
                document.setWordCount(response.getWordCount());
                document.setLanguage(response.getLanguage());
                if (response.getMetadata() != null) {
                    document.setMetadata(response.getMetadata());
                }
                log.info("Document {} processed: {} chunks", documentId, response.getChunkCount());
            } else {
                String error = response != null ? response.getError() : "No response from AI service";
                document.setStatus(DocumentStatus.FAILED);
                document.setErrorMessage(error);
                log.error("Document {} processing failed: {}", documentId, error);
            }
        } catch (Exception e) {
            log.error("Document {} processing exception: {}", documentId, e.getMessage());
            document.setStatus(DocumentStatus.FAILED);
            document.setErrorMessage("Processing failed: " + e.getMessage());
        }

        document.setUpdatedAt(Instant.now());
        documentRepository.save(document);
    }
}

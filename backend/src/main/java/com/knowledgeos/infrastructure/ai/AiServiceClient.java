package com.knowledgeos.infrastructure.ai;

import com.knowledgeos.infrastructure.ai.dto.ChatRequest;
import com.knowledgeos.infrastructure.ai.dto.ChatResponse;
import com.knowledgeos.infrastructure.ai.dto.ProcessDocumentRequest;
import com.knowledgeos.infrastructure.ai.dto.ProcessDocumentResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.Retryable;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Slf4j
@Service
public class AiServiceClient {

    private final RestClient restClient;

    public AiServiceClient(@Value("${app.ai-service.base-url:http://localhost:8000}") String baseUrl) {
        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .defaultHeader("Content-Type", "application/json")
                .build();
    }

    @Retryable(retryFor = RestClientException.class, maxAttempts = 3,
               backoff = @Backoff(delay = 2000, multiplier = 2))
    public ProcessDocumentResponse processDocument(ProcessDocumentRequest request) {
        try {
            return restClient.post()
                    .uri("/api/v1/documents/process")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(ProcessDocumentResponse.class);
        } catch (RestClientException e) {
            log.error("AI service error processing document: {}", e.getMessage());
            throw e;
        }
    }

    public ChatResponse chat(ChatRequest request) {
        try {
            return restClient.post()
                    .uri("/api/v1/chat/query")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(ChatResponse.class);
        } catch (RestClientException e) {
            log.error("AI service chat error: {}", e.getMessage());
            throw new RuntimeException("AI service unavailable: " + e.getMessage());
        }
    }

    public boolean isHealthy() {
        try {
            restClient.get().uri("/health").retrieve().toBodilessEntity();
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}

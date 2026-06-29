package com.knowledgeos.domain.search.controller;

import com.knowledgeos.common.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/v1/search")
@RequiredArgsConstructor
public class SearchController {

    @Value("${app.ai-service.base-url:http://localhost:8000}")
    private String aiServiceUrl;

    @Value("${app.ai-service.enabled:false}")
    private boolean aiEnabled;

    @GetMapping("/semantic")
    public ResponseEntity<Object> semanticSearch(
            @RequestParam String q,
            @RequestParam(defaultValue = "10") int top_k) {

        if (!aiEnabled) {
            return ResponseEntity.ok(Map.of(
                "results", java.util.List.of(),
                "total", 0,
                "query", q
            ));
        }

        try {
            RestClient client = RestClient.create(aiServiceUrl);
            Object result = client.get()
                    .uri("/api/v1/search/semantic?q={q}&top_k={topK}", q, top_k)
                    .retrieve()
                    .body(Object.class);
            return ResponseEntity.ok(result);
        } catch (RestClientException e) {
            log.error("AI search failed: {}", e.getMessage());
            return ResponseEntity.ok(Map.of("results", java.util.List.of(), "total", 0, "query", q));
        }
    }
}

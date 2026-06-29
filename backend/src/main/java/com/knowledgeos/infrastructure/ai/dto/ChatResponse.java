package com.knowledgeos.infrastructure.ai.dto;

import lombok.Data;

import java.util.List;

@Data
public class ChatResponse {
    private String answer;
    private List<SourceDocument> sources;
    private double confidence;
    private List<String> followUpQuestions;

    @Data
    public static class SourceDocument {
        private String documentId;
        private String title;
        private String chunk;
        private double score;
        private int chunkIndex;
    }
}

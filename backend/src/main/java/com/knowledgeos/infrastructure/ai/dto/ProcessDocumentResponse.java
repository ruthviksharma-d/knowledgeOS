package com.knowledgeos.infrastructure.ai.dto;

import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
public class ProcessDocumentResponse {
    private boolean success;
    private String documentId;
    private int chunkCount;
    private int wordCount;
    private String language;
    private Map<String, Object> metadata;
    private String error;
}

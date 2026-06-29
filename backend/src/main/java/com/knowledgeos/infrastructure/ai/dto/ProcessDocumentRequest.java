package com.knowledgeos.infrastructure.ai.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ProcessDocumentRequest {
    private String documentId;
    private String filePath;
    private String mimeType;
    private String title;
}

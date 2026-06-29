package com.knowledgeos.domain.document.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.Map;

@Data
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class DocumentDto {

    private String id;
    private String title;
    private String description;
    private String fileName;
    private Long fileSize;
    private String mimeType;
    private String fileType;
    private String[] tags;
    private String status;
    private Integer chunkCount;
    private Integer wordCount;
    private String language;
    private String errorMessage;
    private Map<String, Object> metadata;
    private String uploadedBy;
    private Instant createdAt;
    private Instant updatedAt;
}

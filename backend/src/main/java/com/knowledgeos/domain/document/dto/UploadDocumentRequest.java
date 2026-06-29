package com.knowledgeos.domain.document.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UploadDocumentRequest {

    @Size(max = 500, message = "Title must not exceed 500 characters")
    private String title;

    @Size(max = 2000, message = "Description must not exceed 2000 characters")
    private String description;

    private String tags; // Comma-separated string from multipart
}

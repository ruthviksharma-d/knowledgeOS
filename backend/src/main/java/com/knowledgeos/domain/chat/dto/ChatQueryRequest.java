package com.knowledgeos.domain.chat.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ChatQueryRequest {

    @NotBlank(message = "Query cannot be empty")
    @Size(max = 2000, message = "Query must not exceed 2000 characters")
    private String query;

    private String conversationId;
}

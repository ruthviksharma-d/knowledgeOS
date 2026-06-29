package com.knowledgeos.domain.chat.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Data
@Builder
public class ChatMessageDto {
    private String id;
    private String conversationId;
    private String role;
    private String content;
    private List<Map<String, Object>> sourceDocuments;
    private Instant createdAt;
}

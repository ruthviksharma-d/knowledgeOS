package com.knowledgeos.infrastructure.ai.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class ChatRequest {
    private String query;
    private String conversationId;
    private String userId;
    private List<MessageDto> history;
    private int topK;

    @Data
    @Builder
    public static class MessageDto {
        private String role;
        private String content;
    }
}

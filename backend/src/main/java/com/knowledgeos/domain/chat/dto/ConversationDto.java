package com.knowledgeos.domain.chat.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;

@Data
@Builder
public class ConversationDto {
    private String id;
    private String title;
    private int messageCount;
    private Instant createdAt;
    private Instant updatedAt;
    private List<ChatMessageDto> messages;
}

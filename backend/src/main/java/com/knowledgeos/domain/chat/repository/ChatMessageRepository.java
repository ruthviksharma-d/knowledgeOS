package com.knowledgeos.domain.chat.repository;

import com.knowledgeos.domain.chat.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, UUID> {

    List<ChatMessage> findByConversationIdOrderByCreatedAtAsc(UUID conversationId);

    // Bounded fetch — last 20 messages, reversed to get chronological order
    List<ChatMessage> findTop20ByConversationIdOrderByCreatedAtDesc(UUID conversationId);

    long countByConversationId(UUID conversationId);
}

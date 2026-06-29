package com.knowledgeos.domain.chat.service;

import com.knowledgeos.common.exception.BusinessException;
import com.knowledgeos.common.exception.ResourceNotFoundException;
import com.knowledgeos.common.response.PageResponse;
import com.knowledgeos.domain.auth.entity.User;
import com.knowledgeos.domain.chat.dto.ChatMessageDto;
import com.knowledgeos.domain.chat.dto.ChatQueryRequest;
import com.knowledgeos.domain.chat.dto.ConversationDto;
import com.knowledgeos.domain.chat.entity.ChatMessage;
import com.knowledgeos.domain.chat.entity.Conversation;
import com.knowledgeos.domain.chat.entity.MessageRole;
import com.knowledgeos.domain.chat.repository.ChatMessageRepository;
import com.knowledgeos.domain.chat.repository.ConversationRepository;
import com.knowledgeos.infrastructure.ai.AiServiceClient;
import com.knowledgeos.infrastructure.ai.dto.ChatRequest;
import com.knowledgeos.infrastructure.ai.dto.ChatResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatService {

    private final ConversationRepository conversationRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final AiServiceClient aiServiceClient;

    @Value("${app.ai-service.enabled:false}")
    private boolean aiEnabled;

    @Transactional
    public ChatMessageDto query(ChatQueryRequest request, User user) {
        Conversation conversation = resolveConversation(request.getConversationId(), request.getQuery(), user);

        // Save user message
        ChatMessage userMessage = ChatMessage.builder()
                .conversation(conversation)
                .role(MessageRole.USER)
                .content(request.getQuery())
                .build();
        chatMessageRepository.save(userMessage);

        // Load bounded history (last 20 messages), reverse for chronological order
        List<ChatMessage> recentHistory = chatMessageRepository
                .findTop20ByConversationIdOrderByCreatedAtDesc(conversation.getId());
        Collections.reverse(recentHistory);

        List<ChatRequest.MessageDto> historyDtos = recentHistory.stream()
                .filter(m -> !m.getId().equals(userMessage.getId()))
                .map(m -> ChatRequest.MessageDto.builder()
                        .role(m.getRole().name().toLowerCase())
                        .content(m.getContent())
                        .build())
                .collect(Collectors.toList());

        ChatResponse aiResponse;
        if (aiEnabled) {
            ChatRequest aiRequest = ChatRequest.builder()
                    .query(request.getQuery())
                    .conversationId(conversation.getId().toString())
                    .userId(user.getId().toString())
                    .history(historyDtos)
                    .topK(5)
                    .build();
            try {
                aiResponse = aiServiceClient.chat(aiRequest);
            } catch (Exception e) {
                log.error("AI service call failed: {}", e.getMessage());
                aiResponse = fallbackResponse();
            }
        } else {
            aiResponse = fallbackResponse();
        }

        List<Map<String, Object>> sources = buildSourcesList(aiResponse);

        ChatMessage assistantMessage = ChatMessage.builder()
                .conversation(conversation)
                .role(MessageRole.ASSISTANT)
                .content(aiResponse.getAnswer())
                .sourceDocuments(sources)
                .build();
        assistantMessage = chatMessageRepository.save(assistantMessage);

        conversation.setUpdatedAt(Instant.now());
        conversationRepository.save(conversation);

        return toMessageDto(assistantMessage, conversation.getId());
    }

    @Transactional(readOnly = true)
    public PageResponse<ConversationDto> listConversations(User user, int page, int size) {
        Page<Conversation> convPage = conversationRepository
                .findByUserIdAndDeletedAtIsNullOrderByUpdatedAtDesc(user.getId(), PageRequest.of(page, Math.min(size, 50)));
        return PageResponse.from(convPage.map(c -> toConversationDto(c, false)));
    }

    @Transactional(readOnly = true)
    public ConversationDto getConversation(UUID id, User user) {
        Conversation conv = conversationRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation", id.toString()));

        if (!conv.getUser().getId().equals(user.getId())) {
            throw new BusinessException("Access denied");
        }

        return toConversationDto(conv, true);
    }

    @Transactional
    public void deleteConversation(UUID id, User user) {
        Conversation conv = conversationRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation", id.toString()));

        if (!conv.getUser().getId().equals(user.getId())) {
            throw new BusinessException("Access denied");
        }

        conv.setDeletedAt(Instant.now());
        conversationRepository.save(conv);
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private Conversation resolveConversation(String conversationId, String firstMessage, User user) {
        if (conversationId != null && !conversationId.isBlank()) {
            Conversation conv = conversationRepository.findByIdAndDeletedAtIsNull(UUID.fromString(conversationId))
                    .orElseThrow(() -> new ResourceNotFoundException("Conversation not found"));
            // IDOR fix: verify ownership before allowing message append
            if (!conv.getUser().getId().equals(user.getId())) {
                throw new BusinessException("Access denied");
            }
            return conv;
        }

        String title = firstMessage.length() > 60
                ? firstMessage.substring(0, 60) + "..."
                : firstMessage;

        Conversation newConv = Conversation.builder()
                .user(user)
                .title(title)
                .build();
        return conversationRepository.save(newConv);
    }

    private ChatResponse fallbackResponse() {
        ChatResponse fallback = new ChatResponse();
        if (aiEnabled) {
            fallback.setAnswer("I'm sorry, the AI service is temporarily unavailable. Please try again in a moment.");
        } else {
            fallback.setAnswer("The AI service is not configured yet. Please add your ANTHROPIC_API_KEY and set AI_SERVICE_ENABLED=true to enable AI responses.");
        }
        fallback.setSources(List.of());
        fallback.setConfidence(0.0);
        fallback.setFollowUpQuestions(List.of());
        return fallback;
    }

    private List<Map<String, Object>> buildSourcesList(ChatResponse aiResponse) {
        if (aiResponse.getSources() == null) return List.of();
        return aiResponse.getSources().stream().map(s -> {
            Map<String, Object> m = new HashMap<>();
            m.put("documentId", s.getDocumentId());
            m.put("title", s.getTitle());
            m.put("chunk", s.getChunk());
            m.put("score", s.getScore());
            m.put("chunkIndex", s.getChunkIndex());
            return (Map<String, Object>) m;
        }).collect(Collectors.toList());
    }

    private ConversationDto toConversationDto(Conversation conv, boolean includeMessages) {
        List<ChatMessageDto> messages = null;
        int messageCount;

        if (includeMessages) {
            List<ChatMessage> msgs = chatMessageRepository.findByConversationIdOrderByCreatedAtAsc(conv.getId());
            messages = msgs.stream().map(m -> toMessageDto(m, conv.getId())).collect(Collectors.toList());
            messageCount = messages.size();
        } else {
            messageCount = (int) chatMessageRepository.countByConversationId(conv.getId());
        }

        return ConversationDto.builder()
                .id(conv.getId().toString())
                .title(conv.getTitle())
                .messageCount(messageCount)
                .createdAt(conv.getCreatedAt())
                .updatedAt(conv.getUpdatedAt())
                .messages(messages)
                .build();
    }

    private ChatMessageDto toMessageDto(ChatMessage msg, UUID conversationId) {
        return ChatMessageDto.builder()
                .id(msg.getId().toString())
                .conversationId(conversationId.toString())
                .role(msg.getRole().name().toLowerCase())
                .content(msg.getContent())
                .sourceDocuments(msg.getSourceDocuments())
                .createdAt(msg.getCreatedAt())
                .build();
    }
}

package com.knowledgeos.domain.chat.controller;

import com.knowledgeos.common.response.ApiResponse;
import com.knowledgeos.common.response.PageResponse;
import com.knowledgeos.domain.auth.entity.User;
import com.knowledgeos.domain.chat.dto.ChatMessageDto;
import com.knowledgeos.domain.chat.dto.ChatQueryRequest;
import com.knowledgeos.domain.chat.dto.ConversationDto;
import com.knowledgeos.domain.chat.service.ChatService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @PostMapping("/query")
    public ResponseEntity<ApiResponse<ChatMessageDto>> query(
            @Valid @RequestBody ChatQueryRequest request,
            @AuthenticationPrincipal User user) {

        ChatMessageDto response = chatService.query(request, user);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/conversations")
    public ResponseEntity<ApiResponse<PageResponse<ConversationDto>>> listConversations(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal User user) {

        return ResponseEntity.ok(ApiResponse.success(chatService.listConversations(user, page, size)));
    }

    @GetMapping("/conversations/{id}")
    public ResponseEntity<ApiResponse<ConversationDto>> getConversation(
            @PathVariable UUID id,
            @AuthenticationPrincipal User user) {

        return ResponseEntity.ok(ApiResponse.success(chatService.getConversation(id, user)));
    }

    @DeleteMapping("/conversations/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteConversation(
            @PathVariable UUID id,
            @AuthenticationPrincipal User user) {

        chatService.deleteConversation(id, user);
        return ResponseEntity.ok(ApiResponse.success("Conversation deleted", null));
    }
}

package com.knowledgeos.domain.analytics.service;

import com.knowledgeos.domain.analytics.dto.AnalyticsDto;
import com.knowledgeos.domain.auth.repository.UserRepository;
import com.knowledgeos.domain.chat.repository.ConversationRepository;
import com.knowledgeos.domain.document.repository.DocumentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final ConversationRepository conversationRepository;

    @Transactional(readOnly = true)
    public AnalyticsDto getOverview() {
        // Single consolidated query for all document stats
        Object[] docStats = documentRepository.getDocumentStats();

        long totalDocs = toLong(docStats[0]);
        long storageBytes = toLong(docStats[1]);
        long ready = toLong(docStats[2]);
        long processing = toLong(docStats[3]);
        long failed = toLong(docStats[4]);

        long totalUsers = userRepository.countActiveUsers();
        long totalConversations = conversationRepository.countByDeletedAtIsNull();

        return AnalyticsDto.builder()
                .totalDocuments(totalDocs)
                .totalUsers(totalUsers)
                .totalConversations(totalConversations)
                .storageUsedBytes(storageBytes)
                .documentsReady(ready)
                .documentsProcessing(processing)
                .documentsFailed(failed)
                .storageUsedFormatted(formatBytes(storageBytes))
                .build();
    }

    private long toLong(Object value) {
        if (value == null) return 0L;
        if (value instanceof Number n) return n.longValue();
        return 0L;
    }

    private String formatBytes(long bytes) {
        if (bytes < 1024) return bytes + " B";
        if (bytes < 1024 * 1024) return String.format("%.1f KB", bytes / 1024.0);
        if (bytes < 1024L * 1024 * 1024) return String.format("%.1f MB", bytes / (1024.0 * 1024));
        return String.format("%.1f GB", bytes / (1024.0 * 1024 * 1024));
    }
}

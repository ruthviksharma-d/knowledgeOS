package com.knowledgeos.domain.analytics.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AnalyticsDto {
    private long totalDocuments;
    private long totalUsers;
    private long totalSearches;
    private long totalConversations;
    private long storageUsedBytes;
    private long documentsReady;
    private long documentsProcessing;
    private long documentsFailed;
    private String storageUsedFormatted;
}

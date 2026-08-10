package com.bnaptitt.backend.module.chatbot.application.dto;

import com.bnaptitt.backend.module.chatbot.domain.model.ChatbotIntent;
import com.bnaptitt.backend.module.chatbot.domain.model.ChartRecommendation;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.Map;

public final class ChatbotDtos {

    private ChatbotDtos() {
    }

    public record CreateSessionRequest(
            @NotNull Long datasetId,
            @NotBlank String tableName,
            String sessionName
    ) {
    }

    public record AskRequest(
            @NotBlank String message
    ) {
    }

    public record DirectSqlRequest(
            @NotBlank String tableName,
            @NotBlank String sql
    ) {
    }

    public record SessionResponse(
            Long id,
            Long datasetId,
            String sessionName,
            String status,
            String tableName
    ) {
    }

    public record ChatbotResponse(
            ChatbotIntent intent,
            double confidence,
            String answer,
            String sql,
            List<Map<String, Object>> data,
            int rowCount,
            long executionTimeMs,
            ChartRecommendation chart
    ) {
    }

    public record ChatMessageResponse(
            Long id,
            String role,
            String content,
            String answer,
            String sql,
            String dataJson,
            String chartJson,
            Long executionTimeMs
    ) {
    }
}

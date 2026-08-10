package com.bnaptitt.backend.module.chatbot.domain.model;

public record SqlGeneration(
        String status,
        String sql,
        String explanation,
        double confidence,
        String clarificationQuestion
) {
    public boolean isSuccess() {
        return "success".equalsIgnoreCase(status) && sql != null && !sql.isBlank();
    }

    public boolean needsClarification() {
        return "clarification".equalsIgnoreCase(status);
    }
}

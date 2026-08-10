package com.bnaptitt.backend.module.chatbot.domain.model;

import java.util.List;
import java.util.Map;

public record QueryResult(
        List<String> columns,
        List<Map<String, Object>> rows,
        long executionTimeMs
) {
    public int rowCount() {
        return rows == null ? 0 : rows.size();
    }
}

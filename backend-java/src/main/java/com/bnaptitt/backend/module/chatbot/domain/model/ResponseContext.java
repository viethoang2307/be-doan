package com.bnaptitt.backend.module.chatbot.domain.model;

import java.util.List;
import java.util.Optional;

public record ResponseContext(
        String question,
        IntentClassification classification,
        List<ColumnMetadata> columns,
        QueryResult queryResult,
        Optional<ChartRecommendation> chart,
        String explanation
) {
}

package com.bnaptitt.backend.module.chatbot.adapter.out.chart;

import com.bnaptitt.backend.module.chatbot.domain.model.ChartRecommendation;
import com.bnaptitt.backend.module.chatbot.domain.model.QueryResult;
import com.bnaptitt.backend.module.chatbot.domain.port.out.ChartRecommendationPort;
import org.springframework.stereotype.Component;

import java.time.temporal.Temporal;
import java.util.Locale;
import java.util.Optional;

/**
 * Deterministic chart strategy. A Groq-backed implementation can replace it
 * later because the application depends on ChartRecommendationPort.
 */
@Component
public class RuleBasedChartRecommendationAdapter implements ChartRecommendationPort {

    @Override
    public Optional<ChartRecommendation> recommend(String question, QueryResult result) {
        if (result.rowCount() == 0 || result.columns().size() < 2) {
            return Optional.empty();
        }

        String xAxis = result.columns().stream()
                .filter(column -> !isNumericColumn(column, result))
                .findFirst()
                .orElse(result.columns().get(0));
        String yAxis = result.columns().stream()
                .filter(column -> isNumericColumn(column, result))
                .findFirst()
                .orElse(result.columns().get(1));

        String normalizedQuestion = question == null ? "" : question.toLowerCase(Locale.ROOT);
        String type = isDateLike(xAxis, result) || normalizedQuestion.contains("tháng")
                || normalizedQuestion.contains("month") || normalizedQuestion.contains("trend")
                ? "line"
                : result.rowCount() <= 8 ? "pie" : "bar";

        return Optional.of(new ChartRecommendation(
                type,
                "Phân tích " + yAxis + " theo " + xAxis,
                xAxis,
                yAxis,
                0.82
        ));
    }

    private boolean isNumericColumn(String column, QueryResult result) {
        return result.rows().stream()
                .map(row -> row.get(column))
                .filter(value -> value != null)
                .findFirst()
                .map(value -> value instanceof Number)
                .orElse(false);
    }

    private boolean isDateLike(String column, QueryResult result) {
        return result.rows().stream()
                .map(row -> row.get(column))
                .filter(value -> value != null)
                .findFirst()
                .map(value -> value instanceof java.util.Date || value instanceof Temporal
                        || column.toLowerCase(Locale.ROOT).contains("date")
                        || column.toLowerCase(Locale.ROOT).contains("month"))
                .orElse(false);
    }
}

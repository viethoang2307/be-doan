package com.bnaptitt.backend.module.chatbot.domain.model;

public record ChartRecommendation(
        String type,
        String title,
        String xAxis,
        String yAxis,
        double confidence
) {
}

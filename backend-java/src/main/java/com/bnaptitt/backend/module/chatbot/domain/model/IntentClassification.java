package com.bnaptitt.backend.module.chatbot.domain.model;

public record IntentClassification(
        ChatbotIntent intent,
        double confidence
) {
}

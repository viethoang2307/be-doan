package com.bnaptitt.backend.module.chatbot.domain.model;

public record ChatTurn(
        String role,
        String content
) {
}

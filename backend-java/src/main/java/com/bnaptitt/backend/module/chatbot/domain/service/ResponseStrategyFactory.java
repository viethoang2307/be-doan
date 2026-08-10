package com.bnaptitt.backend.module.chatbot.domain.service;

import com.bnaptitt.backend.module.chatbot.domain.model.ChatbotIntent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;

/** Factory pattern: choose a response strategy without if/else in the controller. */
@Component
@RequiredArgsConstructor
public class ResponseStrategyFactory {

    private final List<ResponseStrategy> strategies;

    public ResponseStrategy forIntent(ChatbotIntent intent) {
        return strategies.stream()
                .filter(strategy -> strategy.supports(intent))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("No response strategy for " + intent));
    }
}

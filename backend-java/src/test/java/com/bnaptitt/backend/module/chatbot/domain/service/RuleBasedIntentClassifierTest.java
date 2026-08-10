package com.bnaptitt.backend.module.chatbot.domain.service;

import com.bnaptitt.backend.module.chatbot.domain.model.ChatbotIntent;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class RuleBasedIntentClassifierTest {

    private final RuleBasedIntentClassifier classifier = new RuleBasedIntentClassifier();

    @Test
    void recognizesGreetingAfterRemovingVietnameseDiacritics() {
        assertEquals(ChatbotIntent.GREETING, classifier.classify("Xin chào bạn").intent());
    }

    @Test
    void recognizesAnalyticalQuestion() {
        assertEquals(ChatbotIntent.QUERY, classifier.classify("Tổng doanh thu theo tháng").intent());
    }

    @Test
    void recognizesStrategicQuestion() {
        assertEquals(ChatbotIntent.STRATEGIC, classifier.classify("Nên làm gì để cải thiện doanh thu?").intent());
    }
}

package com.bnaptitt.backend.module.chatbot.domain.service;

import com.bnaptitt.backend.module.chatbot.domain.model.ChatbotIntent;
import com.bnaptitt.backend.module.chatbot.domain.model.ResponseContext;

public interface ResponseStrategy {

    boolean supports(ChatbotIntent intent);

    String compose(ResponseContext context);
}

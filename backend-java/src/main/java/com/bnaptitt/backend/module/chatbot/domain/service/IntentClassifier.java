package com.bnaptitt.backend.module.chatbot.domain.service;

import com.bnaptitt.backend.module.chatbot.domain.model.IntentClassification;

public interface IntentClassifier {

    IntentClassification classify(String question);
}

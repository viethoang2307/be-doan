package com.bnaptitt.backend.module.chatbot.domain.port.out;

import com.bnaptitt.backend.module.chatbot.domain.model.ChartRecommendation;
import com.bnaptitt.backend.module.chatbot.domain.model.QueryResult;

import java.util.Optional;

public interface ChartRecommendationPort {

    Optional<ChartRecommendation> recommend(String question, QueryResult result);
}

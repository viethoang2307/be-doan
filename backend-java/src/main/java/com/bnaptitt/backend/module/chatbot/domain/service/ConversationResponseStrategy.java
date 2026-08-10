package com.bnaptitt.backend.module.chatbot.domain.service;

import com.bnaptitt.backend.module.chatbot.domain.model.ChatbotIntent;
import com.bnaptitt.backend.module.chatbot.domain.model.ResponseContext;
import org.springframework.stereotype.Component;

import java.util.stream.Collectors;

@Component
public class ConversationResponseStrategy implements ResponseStrategy {

    @Override
    public boolean supports(ChatbotIntent intent) {
        return intent != ChatbotIntent.QUERY && intent != ChatbotIntent.STRATEGIC;
    }

    @Override
    public String compose(ResponseContext context) {
        return switch (context.classification().intent()) {
            case GREETING -> "Xin chào! Mình có thể giúp bạn hỏi và phân tích dữ liệu trong DuckDB.";
            case HELP -> "Bạn có thể hỏi tổng, trung bình, top, filter, group by hoặc xu hướng theo thời gian.";
            case METADATA -> "Dataset hiện có các cột: " + context.columns().stream()
                    .map(column -> column.name() + " (" + column.dataType() + ")")
                    .collect(Collectors.joining(", "));
            case OFF_TOPIC -> "Mình chỉ hỗ trợ phân tích dữ liệu trong dataset hiện tại.";
            case CLARIFICATION -> "Bạn có thể mô tả rõ hơn câu hỏi được không?";
            default -> "Bạn có thể mô tả rõ hơn yêu cầu phân tích được không?";
        };
    }
}

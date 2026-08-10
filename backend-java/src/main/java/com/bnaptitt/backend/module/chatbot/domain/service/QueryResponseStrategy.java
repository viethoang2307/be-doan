package com.bnaptitt.backend.module.chatbot.domain.service;

import com.bnaptitt.backend.module.chatbot.domain.model.ChatbotIntent;
import com.bnaptitt.backend.module.chatbot.domain.model.ResponseContext;
import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
public class QueryResponseStrategy implements ResponseStrategy {

    @Override
    public boolean supports(ChatbotIntent intent) {
        return intent == ChatbotIntent.QUERY || intent == ChatbotIntent.STRATEGIC;
    }

    @Override
    public String compose(ResponseContext context) {
        if (context.queryResult() == null || context.queryResult().rowCount() == 0) {
            return "Không tìm thấy dữ liệu phù hợp với yêu cầu của bạn.";
        }

        if (context.queryResult().rowCount() == 1 && context.queryResult().columns().size() == 1) {
            String column = context.queryResult().columns().get(0);
            Object value = context.queryResult().rows().get(0).get(column);
            return column + " là **" + formatValue(value) + "**.";
        }

        String answer = "Mình tìm thấy **" + context.queryResult().rowCount() + " kết quả**.";
        if (context.explanation() != null && !context.explanation().isBlank()) {
            answer += "\n\n" + context.explanation();
        }
        if (context.chart().isPresent()) {
            answer += "\n\nMình đã chuẩn bị biểu đồ " + context.chart().get().type() + " để dễ quan sát hơn.";
        }
        return answer;
    }

    private String formatValue(Object value) {
        if (value == null) {
            return "N/A";
        }
        if (value instanceof Number number) {
            return String.format(Locale.US, "%,.2f", number.doubleValue());
        }
        return value.toString();
    }
}

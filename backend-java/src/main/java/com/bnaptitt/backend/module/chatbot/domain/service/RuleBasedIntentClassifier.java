package com.bnaptitt.backend.module.chatbot.domain.service;

import com.bnaptitt.backend.module.chatbot.domain.model.ChatbotIntent;
import com.bnaptitt.backend.module.chatbot.domain.model.IntentClassification;
import org.springframework.stereotype.Component;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Fast deterministic intent classifier.
 *
 * It is intentionally behind the IntentClassifier interface so it can later
 * be replaced by an embedding or LLM adapter without changing the use case.
 */
@Component
public class RuleBasedIntentClassifier implements IntentClassifier {

    private static final Pattern GREETING = Pattern.compile("\\b(xin chao|hello|hi|hey|chao ban)\\b");
    private static final Pattern HELP = Pattern.compile("\\b(help|huong dan|co the hoi gi|lam sao su dung|vi du cau hoi)\\b");
    private static final Pattern METADATA = Pattern.compile("\\b(dataset|cot nao|column|schema|kieu du lieu|mo ta dataset|giai thich cot)\\b");
    private static final Pattern OFF_TOPIC = Pattern.compile("\\b(thoi tiet|tin tuc|ke chuyen|phim hay|cong thuc|viet code)\\b");
    private static final Pattern STRATEGIC = Pattern.compile("\\b(tai sao|vi sao|de xuat|chien luoc|toi uu|cai thien|du doan|xu huong|insight|nguyen nhan|nen lam gi)\\b");

    @Override
    public IntentClassification classify(String question) {
        String normalized = normalize(question);

        if (normalized.length() <= 2 || normalized.matches("[?.!]+")) {
            return new IntentClassification(ChatbotIntent.CLARIFICATION, 0.95);
        }
        if (GREETING.matcher(normalized).find()) {
            return new IntentClassification(ChatbotIntent.GREETING, 0.98);
        }
        if (OFF_TOPIC.matcher(normalized).find()) {
            return new IntentClassification(ChatbotIntent.OFF_TOPIC, 0.90);
        }
        if (HELP.matcher(normalized).find()) {
            return new IntentClassification(ChatbotIntent.HELP, 0.90);
        }
        if (METADATA.matcher(normalized).find() && !containsQueryVerb(normalized)) {
            return new IntentClassification(ChatbotIntent.METADATA, 0.88);
        }
        if (STRATEGIC.matcher(normalized).find()) {
            return new IntentClassification(ChatbotIntent.STRATEGIC, 0.85);
        }
        return new IntentClassification(ChatbotIntent.QUERY, 0.78);
    }

    private boolean containsQueryVerb(String value) {
        return value.matches(".*\\b(tong|sum|count|bao nhieu|top|trung binh|average|show|list|liet ke|theo)\\b.*");
    }

    private String normalize(String value) {
        if (value == null) {
            return "";
        }
        String decomposed = Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return decomposed.toLowerCase(Locale.ROOT).trim();
    }
}

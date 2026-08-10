package com.bnaptitt.backend.module.chatbot.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Centralized configuration for the chatbot bounded context.
 *
 * Keeping configuration in one typed object avoids scattering @Value fields
 * across application services and adapters.
 */
@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "chatbot")
public class ChatbotProperties {

    private int maxRows = 1000;
    private Groq groq = new Groq();

    @Getter
    @Setter
    public static class Groq {
        private boolean enabled = true;
        private String apiKey;
        private String baseUrl = "https://api.groq.com/openai/v1";
        private String model = "llama-3.3-70b-versatile";
        private double temperature = 0.1;
    }
}

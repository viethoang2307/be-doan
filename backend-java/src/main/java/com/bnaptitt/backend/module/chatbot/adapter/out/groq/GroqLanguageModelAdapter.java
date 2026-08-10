package com.bnaptitt.backend.module.chatbot.adapter.out.groq;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.bnaptitt.backend.global.exception.ApiException;
import com.bnaptitt.backend.module.chatbot.config.ChatbotProperties;
import com.bnaptitt.backend.module.chatbot.domain.model.ChatTurn;
import com.bnaptitt.backend.module.chatbot.domain.model.ColumnMetadata;
import com.bnaptitt.backend.module.chatbot.domain.model.SqlGeneration;
import com.bnaptitt.backend.module.chatbot.domain.port.out.LanguageModelPort;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;

/**
 * Groq/OpenAI-compatible adapter. The rest of the application does not know
 * about HTTP, JSON payloads, model names or Groq SDK details.
 */
@Component
@RequiredArgsConstructor
public class GroqLanguageModelAdapter implements LanguageModelPort {

    private final ChatbotProperties properties;
    private final ObjectMapper objectMapper;

    @Override
    public SqlGeneration generateSql(
            String question,
            String tableName,
            List<ColumnMetadata> columns,
            List<ChatTurn> conversationHistory
    ) {
        ChatbotProperties.Groq groq = properties.getGroq();
        if (!groq.isEnabled() || groq.getApiKey() == null || groq.getApiKey().isBlank()) {
            throw new ApiException("GROQ_API_KEY chưa được cấu hình", HttpStatus.SERVICE_UNAVAILABLE);
        }

        try {
            RestClient client = RestClient.builder()
                    .baseUrl(groq.getBaseUrl())
                    .defaultHeader("Authorization", "Bearer " + groq.getApiKey())
                    .defaultHeader("Content-Type", "application/json")
                    .build();

            ObjectNode body = objectMapper.createObjectNode();
            body.put("model", groq.getModel());
            body.put("temperature", groq.getTemperature());
            body.put("max_tokens", 1200);
            body.putObject("response_format").put("type", "json_object");

            ArrayNode messages = body.putArray("messages");
            messages.addObject()
                    .put("role", "system")
                    .put("content", buildSystemPrompt(tableName, columns));

            for (ChatTurn turn : conversationHistory) {
                messages.addObject()
                        .put("role", turn.role())
                        .put("content", turn.content());
            }
            messages.addObject().put("role", "user").put("content", question);

            JsonNode response = client.post()
                    .uri("/chat/completions")
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);

            String content = response == null
                    ? null
                    : response.path("choices").path(0).path("message").path("content").asText(null);

            if (content == null || content.isBlank()) {
                throw new ApiException("LLM không trả về nội dung", HttpStatus.BAD_GATEWAY);
            }

            JsonNode generated = objectMapper.readTree(removeMarkdown(content));
            return new SqlGeneration(
                    generated.path("status").asText("error"),
                    generated.path("sql").asText(null),
                    generated.path("explanation").asText(null),
                    generated.path("confidence").asDouble(0.0),
                    generated.path("clarificationQuestion").asText(null)
            );
        } catch (ApiException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new ApiException("Không thể gọi Groq NL2SQL: " + exception.getMessage(), HttpStatus.BAD_GATEWAY);
        }
    }

    private String buildSystemPrompt(String tableName, List<ColumnMetadata> columns) {
        String schema = columns.stream()
                .map(column -> "- " + column.name() + ": " + column.dataType())
                .collect(java.util.stream.Collectors.joining("\n"));

        return """
                You are a data analyst. Convert Vietnamese or English questions into valid DuckDB SQL.
                Return JSON only with this shape:
                {"status":"success|clarification","sql":"SELECT ...","explanation":"...","confidence":0.9,"clarificationQuestion":"..."}

                Rules:
                - Only query the table provided below.
                - Generate SELECT or WITH statements only.
                - Use DuckDB syntax.
                - If the question is vague, return clarification instead of guessing.
                - Answer explanation in Vietnamese.

                Table: %s
                Columns:
                %s
                """.formatted(tableName, schema);
    }

    private String removeMarkdown(String value) {
        return value.replaceAll("(?i)```json", "")
                .replaceAll("(?i)```sql", "")
                .replaceAll("```", "")
                .trim();
    }
}

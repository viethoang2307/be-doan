package com.bnaptitt.backend.module.chatbot.application;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.bnaptitt.backend.global.exception.ApiException;
import com.bnaptitt.backend.module.chatbot.application.dto.ChatbotDtos;
import com.bnaptitt.backend.module.chatbot.config.ChatbotProperties;
import com.bnaptitt.backend.module.chatbot.domain.model.*;
import com.bnaptitt.backend.module.chatbot.domain.port.out.AnalyticalQueryPort;
import com.bnaptitt.backend.module.chatbot.domain.port.out.ChartRecommendationPort;
import com.bnaptitt.backend.module.chatbot.domain.port.out.LanguageModelPort;
import com.bnaptitt.backend.module.chatbot.domain.service.*;
import com.bnaptitt.backend.module.chatbot.entity.AnalysisSessionEntity;
import com.bnaptitt.backend.module.chatbot.entity.ChatMessageEntity;
import com.bnaptitt.backend.module.chatbot.repository.AnalysisSessionRepository;
import com.bnaptitt.backend.module.chatbot.repository.ChatMessageRepository;
import com.bnaptitt.backend.module.user.entity.UserEntity;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Application service / facade for the chatbot use cases.
 * It coordinates domain policies and output ports, while the controller only
 * translates HTTP into commands.
 */
@Service
@RequiredArgsConstructor
public class ChatbotApplicationService {

    private final AnalysisSessionRepository sessionRepository;
    private final ChatMessageRepository messageRepository;
    private final AnalyticalQueryPort analyticalQueryPort;
    private final LanguageModelPort languageModelPort;
    private final ChartRecommendationPort chartRecommendationPort;
    private final IntentClassifier intentClassifier;
    private final SqlGuard sqlGuard;
    private final ResponseStrategyFactory responseStrategyFactory;
    private final ChatbotProperties chatbotProperties;
    private final ObjectMapper objectMapper;

    public ChatbotDtos.SessionResponse createSession(
            ChatbotDtos.CreateSessionRequest request,
            UserEntity user
    ) {
        String tableName = validateIdentifier(request.tableName());
        analyticalQueryPort.describe(tableName);

        AnalysisSessionEntity session = AnalysisSessionEntity.builder()
                .user(user)
                .datasetId(request.datasetId())
                .sessionName(request.sessionName() == null || request.sessionName().isBlank()
                        ? "Analysis session - " + request.datasetId()
                        : request.sessionName())
                .status(AnalysisSessionEntity.Status.READY)
                .duckdbTableName(tableName)
                .build();

        return toSessionResponse(sessionRepository.save(session));
    }

    public List<ChatbotDtos.SessionResponse> getSessions(UserEntity user) {
        return sessionRepository.findAllByUser_IdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::toSessionResponse)
                .toList();
    }

    public ChatbotDtos.ChatbotResponse ask(
            Long sessionId,
            ChatbotDtos.AskRequest request,
            UserEntity user
    ) {
        AnalysisSessionEntity session = getOwnedSession(sessionId, user);
        String question = request.message().trim();
        List<ChatTurn> conversationHistory = getConversationHistory(sessionId);

        saveMessage(session, "user", question, null, null, null, null, null);
        session.setStatus(AnalysisSessionEntity.Status.ANALYZING);
        sessionRepository.save(session);

        try {
            IntentClassification classification = intentClassifier.classify(question);
            List<ColumnMetadata> columns = requiresSchema(classification.intent())
                    ? analyticalQueryPort.describe(session.getDuckdbTableName())
                    : List.of();

            if (classification.intent() != ChatbotIntent.QUERY
                    && classification.intent() != ChatbotIntent.STRATEGIC) {
                String answer = responseStrategyFactory
                        .forIntent(classification.intent())
                        .compose(new ResponseContext(
                                question,
                                classification,
                                columns,
                                null,
                                Optional.empty(),
                                null
                        ));

                saveMessage(session, "assistant", answer, answer, null, List.of(), null, 0L);
                markReady(session);
                return new ChatbotDtos.ChatbotResponse(
                        classification.intent(),
                        classification.confidence(),
                        answer,
                        null,
                        List.of(),
                        0,
                        0,
                        null
                );
            }

            SqlGeneration generation = languageModelPort.generateSql(
                    question,
                    session.getDuckdbTableName(),
                    columns,
                    conversationHistory
            );

            if (generation.needsClarification()) {
                String answer = Optional.ofNullable(generation.clarificationQuestion())
                        .filter(value -> !value.isBlank())
                        .orElse("Bạn có thể mô tả rõ hơn câu hỏi được không?");
                saveMessage(session, "assistant", answer, answer, null, List.of(), null, 0L);
                markReady(session);
                return new ChatbotDtos.ChatbotResponse(
                        ChatbotIntent.CLARIFICATION,
                        generation.confidence(),
                        answer,
                        null,
                        List.of(),
                        0,
                        0,
                        null
                );
            }

            if (!generation.isSuccess()) {
                throw new ApiException("LLM không sinh được SQL hợp lệ", HttpStatus.BAD_GATEWAY);
            }

            String safeSql = sqlGuard.validateAndNormalize(
                    generation.sql(),
                    Set.of(session.getDuckdbTableName())
            );
            QueryResult result = analyticalQueryPort.execute(safeSql, chatbotProperties.getMaxRows());
            Optional<ChartRecommendation> chart = chartRecommendationPort.recommend(question, result);
            String answer = responseStrategyFactory
                    .forIntent(classification.intent())
                    .compose(new ResponseContext(
                            question,
                            classification,
                            columns,
                            result,
                            chart,
                            generation.explanation()
                    ));

            saveMessage(session, "assistant", answer, answer, safeSql, result.rows(), chart.orElse(null), result.executionTimeMs());
            markReady(session);
            return new ChatbotDtos.ChatbotResponse(
                    classification.intent(),
                    generation.confidence(),
                    answer,
                    safeSql,
                    result.rows(),
                    result.rowCount(),
                    result.executionTimeMs(),
                    chart.orElse(null)
            );
        } catch (RuntimeException exception) {
            String errorMessage = "Không thể xử lý câu hỏi: " + exception.getMessage();
            saveMessage(session, "assistant", errorMessage, errorMessage, null, List.of(), null, 0L);
            markReady(session);
            throw exception;
        }
    }

    public ChatbotDtos.ChatbotResponse executeDirectSql(
            ChatbotDtos.DirectSqlRequest request,
            UserEntity user
    ) {
        String tableName = validateIdentifier(request.tableName());
        if (!sessionRepository.existsByUser_IdAndDuckdbTableName(user.getId(), tableName)) {
            throw new ApiException("Bạn không có quyền truy cập table này", HttpStatus.FORBIDDEN);
        }

        String safeSql = sqlGuard.validateAndNormalize(request.sql(), Set.of(tableName));
        QueryResult result = analyticalQueryPort.execute(safeSql, chatbotProperties.getMaxRows());
        Optional<ChartRecommendation> chart = chartRecommendationPort.recommend(safeSql, result);
        IntentClassification classification = new IntentClassification(ChatbotIntent.QUERY, 1.0);
        String answer = responseStrategyFactory.forIntent(ChatbotIntent.QUERY).compose(
                new ResponseContext(safeSql, classification, List.of(), result, chart, null)
        );

        return new ChatbotDtos.ChatbotResponse(
                ChatbotIntent.QUERY,
                1.0,
                answer,
                safeSql,
                result.rows(),
                result.rowCount(),
                result.executionTimeMs(),
                chart.orElse(null)
        );
    }

    public List<ChatbotDtos.ChatMessageResponse> getHistory(Long sessionId, UserEntity user) {
        getOwnedSession(sessionId, user);
        return messageRepository.findAllBySession_IdOrderByCreatedAtAsc(sessionId)
                .stream()
                .map(message -> new ChatbotDtos.ChatMessageResponse(
                        message.getId(),
                        message.getRole(),
                        message.getContent(),
                        message.getAnswer(),
                        message.getSqlQuery(),
                        message.getDataJson(),
                        message.getChartJson(),
                        message.getExecutionTimeMs()
                ))
                .toList();
    }

    private List<ChatTurn> getConversationHistory(Long sessionId) {
        List<ChatMessageEntity> latest = messageRepository
                .findTop10BySession_IdOrderByCreatedAtDesc(sessionId);
        Collections.reverse(latest);
        return latest.stream()
                .map(message -> new ChatTurn(
                        "user".equals(message.getRole()) ? "user" : "assistant",
                        Optional.ofNullable(message.getAnswer()).orElse(message.getContent())
                ))
                .collect(Collectors.toList());
    }

    private AnalysisSessionEntity getOwnedSession(Long sessionId, UserEntity user) {
        return sessionRepository.findByIdAndUser_Id(sessionId, user.getId())
                .orElseThrow(() -> new ApiException("Không tìm thấy analysis session", HttpStatus.NOT_FOUND));
    }

    private void saveMessage(
            AnalysisSessionEntity session,
            String role,
            String content,
            String answer,
            String sql,
            Object data,
            ChartRecommendation chart,
            Long executionTimeMs
    ) {
        ChatMessageEntity message = ChatMessageEntity.builder()
                .session(session)
                .role(role)
                .content(content)
                .answer(answer)
                .sqlQuery(sql)
                .dataJson(toJson(data))
                .chartJson(toJson(chart))
                .executionTimeMs(executionTimeMs)
                .build();
        messageRepository.save(message);
    }

    private void markReady(AnalysisSessionEntity session) {
        session.setStatus(AnalysisSessionEntity.Status.READY);
        sessionRepository.save(session);
    }

    private ChatbotDtos.SessionResponse toSessionResponse(AnalysisSessionEntity session) {
        return new ChatbotDtos.SessionResponse(
                session.getId(),
                session.getDatasetId(),
                session.getSessionName(),
                session.getStatus().name(),
                session.getDuckdbTableName()
        );
    }

    private String validateIdentifier(String value) {
        if (value == null || !value.matches("[A-Za-z_][A-Za-z0-9_]*")) {
            throw new ApiException("Tên table không hợp lệ", HttpStatus.BAD_REQUEST);
        }
        return value;
    }

    private boolean requiresSchema(ChatbotIntent intent) {
        return intent == ChatbotIntent.QUERY
                || intent == ChatbotIntent.STRATEGIC
                || intent == ChatbotIntent.METADATA;
    }

    private String toJson(Object value) {
        if (value == null) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException exception) {
            throw new ApiException("Không thể serialize chatbot result", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}

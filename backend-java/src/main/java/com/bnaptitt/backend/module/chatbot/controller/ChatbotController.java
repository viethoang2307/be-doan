package com.bnaptitt.backend.module.chatbot.controller;

import com.bnaptitt.backend.global.response.ApiResponse;
import com.bnaptitt.backend.module.chatbot.application.ChatbotApplicationService;
import com.bnaptitt.backend.module.chatbot.application.CurrentUserService;
import com.bnaptitt.backend.module.chatbot.application.dto.ChatbotDtos;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;

@RestController
@RequestMapping("/api/v1/chatbot")
@RequiredArgsConstructor
@Validated
public class ChatbotController {

    private final ChatbotApplicationService chatbotApplicationService;
    private final CurrentUserService currentUserService;

    @PostMapping("/sessions")
    public ApiResponse<ChatbotDtos.SessionResponse> createSession(
            @Valid @RequestBody ChatbotDtos.CreateSessionRequest request
    ) {
        return ApiResponse.success(
                "Tạo analysis session thành công",
                chatbotApplicationService.createSession(request, currentUserService.requireCurrentUser())
        );
    }

    @GetMapping("/sessions")
    public ApiResponse<List<ChatbotDtos.SessionResponse>> getSessions() {
        return ApiResponse.success(
                "Lấy danh sách session thành công",
                chatbotApplicationService.getSessions(currentUserService.requireCurrentUser())
        );
    }

    @PostMapping("/sessions/{sessionId}/messages")
    public ApiResponse<ChatbotDtos.ChatbotResponse> ask(
            @PathVariable Long sessionId,
            @Valid @RequestBody ChatbotDtos.AskRequest request
    ) {
        return ApiResponse.success(
                "Xử lý câu hỏi thành công",
                chatbotApplicationService.ask(
                        sessionId,
                        request,
                        currentUserService.requireCurrentUser()
                )
        );
    }

    @GetMapping("/sessions/{sessionId}/messages")
    public ApiResponse<List<ChatbotDtos.ChatMessageResponse>> getHistory(
            @PathVariable Long sessionId
    ) {
        return ApiResponse.success(
                "Lấy lịch sử chat thành công",
                chatbotApplicationService.getHistory(
                        sessionId,
                        currentUserService.requireCurrentUser()
                )
        );
    }

    /** Direct SQL endpoint retained for development/debugging, now session-scoped and guarded. */
    @PostMapping("/query")
    public ApiResponse<ChatbotDtos.ChatbotResponse> executeQuery(
            @Valid @RequestBody ChatbotDtos.DirectSqlRequest request
    ) {
        return ApiResponse.success(
                "Thực thi truy vấn thành công",
                chatbotApplicationService.executeDirectSql(
                        request,
                        currentUserService.requireCurrentUser()
                )
        );
    }
}

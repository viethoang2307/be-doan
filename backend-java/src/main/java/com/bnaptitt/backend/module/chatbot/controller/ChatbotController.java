package com.bnaptitt.backend.module.chatbot.controller;

import com.bnaptitt.backend.global.response.ApiResponse;
import com.bnaptitt.backend.module.chatbot.service.DuckDBService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.sql.SQLException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/chatbot")
@RequiredArgsConstructor
@Tag(name = "AI Data Analytics Chatbot", description = "APIs truy vấn phân tích dữ liệu qua DuckDB & LLM")
public class ChatbotController {

    private final DuckDBService duckDBService;

    @PostMapping("/query")
    @Operation(summary = "Thực thi truy vấn DuckDB SQL trực tiếp")
    public ApiResponse<List<Map<String, Object>>> executeQuery(@RequestBody Map<String, String> request) {
        String sql = request.get("sql");
        if (sql == null || sql.trim().isEmpty()) {
            return ApiResponse.error("Câu lệnh SQL không được để trống");
        }
        try {
            List<Map<String, Object>> result = duckDBService.executeQuery(sql);
            return ApiResponse.success("Thực thi truy vấn thành công", result);
        } catch (SQLException e) {
            return ApiResponse.error("Lỗi thực thi SQL: " + e.getMessage());
        }
    }
}

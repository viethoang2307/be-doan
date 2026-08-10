package com.bnaptitt.backend.module.chatbot.domain.service;

import com.bnaptitt.backend.global.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Application-level SQL policy. It is defense in depth, not the only security
 * boundary; the database connection should also be read-only in production.
 */
@Component
public class ReadOnlySqlGuard implements SqlGuard {

    private static final Pattern TABLE_REFERENCE = Pattern.compile(
            "\\b(?:FROM|JOIN)\\s+[\\\"'`]?([A-Za-z_][A-Za-z0-9_]*)[\\\"'`]?",
            Pattern.CASE_INSENSITIVE
    );

    @Override
    public String validateAndNormalize(String sql, Set<String> allowedTables) {
        if (sql == null || sql.isBlank()) {
            throw new ApiException("SQL query không được để trống", HttpStatus.BAD_REQUEST);
        }

        String normalized = removeMarkdown(sql).trim();
        String upper = normalized.toUpperCase(Locale.ROOT);

        if (!upper.startsWith("SELECT") && !upper.startsWith("WITH")) {
            throw new ApiException("Chỉ cho phép SELECT hoặc WITH query", HttpStatus.BAD_REQUEST);
        }
        if (normalized.contains(";")) {
            throw new ApiException("Không cho phép multiple SQL statements", HttpStatus.BAD_REQUEST);
        }
        if (upper.matches(".*\\b(DROP|DELETE|TRUNCATE|ALTER|CREATE|INSERT|UPDATE|MERGE|CALL|COPY)\\b.*")) {
            throw new ApiException("SQL chứa thao tác ghi hoặc thay đổi schema", HttpStatus.BAD_REQUEST);
        }

        Matcher matcher = TABLE_REFERENCE.matcher(normalized);
        Set<String> normalizedAllowed = allowedTables.stream()
                .map(value -> value.toLowerCase(Locale.ROOT))
                .collect(java.util.stream.Collectors.toSet());

        while (matcher.find()) {
            String table = matcher.group(1).toLowerCase(Locale.ROOT);
            if (!normalizedAllowed.contains(table)) {
                throw new ApiException("Không được truy cập table: " + table, HttpStatus.FORBIDDEN);
            }
        }

        return normalized;
    }

    private String removeMarkdown(String sql) {
        return sql.replaceAll("(?i)```sql", "")
                .replaceAll("```", "");
    }
}

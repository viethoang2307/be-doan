package com.bnaptitt.backend.module.chatbot.service;

import com.bnaptitt.backend.global.exception.ApiException;
import com.bnaptitt.backend.module.chatbot.domain.model.ColumnMetadata;
import com.bnaptitt.backend.module.chatbot.domain.model.QueryResult;
import com.bnaptitt.backend.module.chatbot.domain.port.out.AnalyticalQueryPort;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.sql.*;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
public class DuckDBService implements AnalyticalQueryPort {

    private static final Pattern LIMIT_PATTERN = Pattern.compile("(?i)\\bLIMIT\\s+(\\d+)");

    @Value("${duckdb.path:./data/analysis.duckdb}")
    private String duckdbPath;

    private Connection connection;

    @PostConstruct
    public void init() {
        try {
            Class.forName("org.duckdb.DuckDBDriver");
            this.connection = DriverManager.getConnection("jdbc:duckdb:" + duckdbPath);
            log.info("DuckDB initialized at {}", duckdbPath);
        } catch (Exception exception) {
            throw new IllegalStateException("Cannot initialize DuckDB", exception);
        }
    }

    @Override
    public synchronized List<ColumnMetadata> describe(String tableName) {
        String safeTableName = validateIdentifier(tableName);
        ensureConnection();
        List<ColumnMetadata> columns = new ArrayList<>();

        try (Statement statement = connection.createStatement();
             ResultSet resultSet = statement.executeQuery("DESCRIBE \"" + safeTableName + "\"")) {
            while (resultSet.next()) {
                columns.add(new ColumnMetadata(
                        resultSet.getString("column_name"),
                        resultSet.getString("column_type")
                ));
            }
            if (columns.isEmpty()) {
                throw new ApiException("Table không có column: " + safeTableName, HttpStatus.NOT_FOUND);
            }
            return columns;
        } catch (SQLException exception) {
            throw new ApiException("Không thể đọc schema DuckDB: " + exception.getMessage(), HttpStatus.BAD_REQUEST);
        }
    }

    @Override
    public synchronized QueryResult execute(String sql, int maxRows) {
        ensureConnection();
        long startedAt = System.currentTimeMillis();
        String boundedSql = ensureLimit(sql, maxRows);

        try (Statement statement = connection.createStatement();
             ResultSet resultSet = statement.executeQuery(boundedSql)) {
            ResultSetMetaData metadata = resultSet.getMetaData();
            List<String> columns = new ArrayList<>();
            for (int i = 1; i <= metadata.getColumnCount(); i++) {
                columns.add(metadata.getColumnLabel(i));
            }

            List<Map<String, Object>> rows = new ArrayList<>();
            while (resultSet.next()) {
                Map<String, Object> row = new LinkedHashMap<>();
                for (int i = 1; i <= metadata.getColumnCount(); i++) {
                    row.put(metadata.getColumnLabel(i), resultSet.getObject(i));
                }
                rows.add(row);
            }

            return new QueryResult(columns, rows, System.currentTimeMillis() - startedAt);
        } catch (SQLException exception) {
            throw new ApiException("Lỗi thực thi DuckDB SQL: " + exception.getMessage(), HttpStatus.BAD_REQUEST);
        }
    }

    /** Kept for compatibility with the old direct-SQL service API. */
    public synchronized List<Map<String, Object>> executeQuery(String sql) throws SQLException {
        ensureConnection();
        try (Statement statement = connection.createStatement();
             ResultSet resultSet = statement.executeQuery(sql)) {
            ResultSetMetaData metadata = resultSet.getMetaData();
            List<Map<String, Object>> results = new ArrayList<>();
            while (resultSet.next()) {
                Map<String, Object> row = new LinkedHashMap<>();
                for (int i = 1; i <= metadata.getColumnCount(); i++) {
                    row.put(metadata.getColumnLabel(i), resultSet.getObject(i));
                }
                results.add(row);
            }
            return results;
        }
    }

    @PreDestroy
    public synchronized void close() {
        try {
            if (connection != null && !connection.isClosed()) {
                connection.close();
                log.info("DuckDB connection closed");
            }
        } catch (SQLException exception) {
            log.error("Could not close DuckDB", exception);
        }
    }

    private void ensureConnection() {
        try {
            if (connection == null || connection.isClosed()) {
                throw new ApiException("DuckDB connection is closed", HttpStatus.SERVICE_UNAVAILABLE);
            }
        } catch (SQLException exception) {
            throw new ApiException("Cannot inspect DuckDB connection", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    private String validateIdentifier(String value) {
        if (value == null || !value.matches("[A-Za-z_][A-Za-z0-9_]*")) {
            throw new ApiException("Tên table không hợp lệ", HttpStatus.BAD_REQUEST);
        }
        return value;
    }

    private String ensureLimit(String sql, int maxRows) {
        int safeMaxRows = Math.max(1, maxRows);
        Matcher matcher = LIMIT_PATTERN.matcher(sql);
        if (matcher.find()) {
            long requestedRows;
            try {
                requestedRows = Long.parseLong(matcher.group(1));
            } catch (NumberFormatException exception) {
                requestedRows = safeMaxRows;
            }
            long boundedRows = Math.min(requestedRows, safeMaxRows);
            return matcher.replaceFirst("LIMIT " + boundedRows);
        }
        return sql + " LIMIT " + safeMaxRows;
    }
}

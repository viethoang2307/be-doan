package com.bnaptitt.backend.module.chatbot.service;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.sql.*;
import java.util.*;

@Slf4j
@Service
public class DuckDBService {

    @Value("${duckdb.path:./data/analysis.duckdb}")
    private String duckdbPath;

    private Connection connection;

    @PostConstruct
    public void init() {
        try {
            Class.forName("org.duckdb.DuckDBDriver");
            String url = "jdbc:duckdb:" + duckdbPath;
            this.connection = DriverManager.getConnection(url);
            log.info("✅ Shared DuckDB JDBC Connection initialized successfully at path: {}", duckdbPath);
        } catch (Exception e) {
            log.error("❌ Failed to initialize DuckDB JDBC Connection: {}", e.getMessage(), e);
        }
    }

    public synchronized List<Map<String, Object>> executeQuery(String sql) throws SQLException {
        if (connection == null || connection.isClosed()) {
            throw new SQLException("DuckDB connection is closed");
        }

        List<Map<String, Object>> results = new ArrayList<>();
        try (Statement statement = connection.createStatement();
             ResultSet resultSet = statement.executeQuery(sql)) {

            ResultSetMetaData metaData = resultSet.getMetaData();
            int columnCount = metaData.getColumnCount();

            while (resultSet.next()) {
                Map<String, Object> row = new LinkedHashMap<>();
                for (int i = 1; i <= columnCount; i++) {
                    String columnName = metaData.getColumnLabel(i);
                    Object value = resultSet.getObject(i);
                    row.put(columnName, value);
                }
                results.add(row);
            }
        }
        return results;
    }

    @PreDestroy
    public void close() {
        try {
            if (connection != null && !connection.isClosed()) {
                connection.close();
                log.info("🔒 Shared DuckDB JDBC Connection closed successfully");
            }
        } catch (SQLException e) {
            log.error("Error closing DuckDB JDBC Connection: {}", e.getMessage());
        }
    }
}

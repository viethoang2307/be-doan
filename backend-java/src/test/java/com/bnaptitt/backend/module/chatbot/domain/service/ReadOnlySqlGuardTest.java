package com.bnaptitt.backend.module.chatbot.domain.service;

import com.bnaptitt.backend.global.exception.ApiException;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class ReadOnlySqlGuardTest {

    private final ReadOnlySqlGuard guard = new ReadOnlySqlGuard();
    private final Set<String> allowedTables = Set.of("sales_data");

    @Test
    void acceptsSelectFromAllowedTable() {
        String sql = guard.validateAndNormalize(
                "```sql\nSELECT region, SUM(revenue) AS total FROM sales_data GROUP BY region\n```",
                allowedTables
        );

        assertEquals("SELECT region, SUM(revenue) AS total FROM sales_data GROUP BY region", sql);
    }

    @Test
    void rejectsWriteStatement() {
        assertThrows(ApiException.class, () -> guard.validateAndNormalize(
                "DELETE FROM sales_data",
                allowedTables
        ));
    }

    @Test
    void rejectsTableOutsideSession() {
        assertThrows(ApiException.class, () -> guard.validateAndNormalize(
                "SELECT * FROM users",
                allowedTables
        ));
    }

    @Test
    void rejectsMultipleStatements() {
        assertThrows(ApiException.class, () -> guard.validateAndNormalize(
                "SELECT * FROM sales_data; DROP TABLE sales_data",
                allowedTables
        ));
    }
}

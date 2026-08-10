package com.bnaptitt.backend.module.chatbot.domain.port.out;

import com.bnaptitt.backend.module.chatbot.domain.model.ColumnMetadata;
import com.bnaptitt.backend.module.chatbot.domain.model.QueryResult;

import java.util.List;

/**
 * Output port for analytical storage.
 * The application layer knows what it needs, not how DuckDB works.
 */
public interface AnalyticalQueryPort {

    List<ColumnMetadata> describe(String tableName);

    QueryResult execute(String sql, int maxRows);
}

package com.bnaptitt.backend.module.chatbot.domain.port.out;

import com.bnaptitt.backend.module.chatbot.domain.model.ChatTurn;
import com.bnaptitt.backend.module.chatbot.domain.model.ColumnMetadata;
import com.bnaptitt.backend.module.chatbot.domain.model.SqlGeneration;

import java.util.List;

/**
 * Output port for an LLM provider. Groq is only one adapter of this port.
 */
public interface LanguageModelPort {

    SqlGeneration generateSql(
            String question,
            String tableName,
            List<ColumnMetadata> columns,
            List<ChatTurn> conversationHistory
    );
}

package com.bnaptitt.backend.module.chatbot.domain.service;

import java.util.Set;

public interface SqlGuard {

    String validateAndNormalize(String sql, Set<String> allowedTables);
}

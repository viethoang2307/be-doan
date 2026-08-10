package com.bnaptitt.backend.module.chatbot.repository;

import com.bnaptitt.backend.module.chatbot.entity.AnalysisSessionEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AnalysisSessionRepository extends JpaRepository<AnalysisSessionEntity, Long> {

    Optional<AnalysisSessionEntity> findByIdAndUser_Id(Long id, Long userId);

    boolean existsByUser_IdAndDuckdbTableName(Long userId, String duckdbTableName);

    List<AnalysisSessionEntity> findAllByUser_IdOrderByCreatedAtDesc(Long userId);
}

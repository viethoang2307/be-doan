package com.bnaptitt.backend.module.chatbot.repository;

import com.bnaptitt.backend.module.chatbot.entity.ChatMessageEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessageEntity, Long> {

    List<ChatMessageEntity> findTop10BySession_IdOrderByCreatedAtDesc(Long sessionId);

    List<ChatMessageEntity> findAllBySession_IdOrderByCreatedAtAsc(Long sessionId);
}

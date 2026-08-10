package com.bnaptitt.backend.module.chatbot.entity;

import com.bnaptitt.backend.global.entity.BaseEntity;
import com.bnaptitt.backend.module.user.entity.UserEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "analysis_sessions")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AnalysisSessionEntity extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private UserEntity user;

    @Column(name = "dataset_id")
    private Long datasetId;

    @Column(name = "session_name", nullable = false, length = 255)
    private String sessionName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private Status status = Status.READY;

    @Column(name = "duckdb_table_name", nullable = false, length = 255)
    private String duckdbTableName;

    public enum Status {
        INITIALIZING,
        READY,
        ANALYZING,
        ERROR,
        CLOSED
    }
}

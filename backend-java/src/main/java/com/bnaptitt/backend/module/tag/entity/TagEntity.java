package com.bnaptitt.backend.module.tag.entity;

import com.bnaptitt.backend.global.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "tags")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TagEntity extends BaseEntity {

    @Column(name = "name", nullable = false, length = 100, unique = true)
    private String name;
}

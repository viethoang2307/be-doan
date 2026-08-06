package com.bnaptitt.backend.module.user.entity;

import com.bnaptitt.backend.global.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserEntity extends BaseEntity {

    @Column(name = "email", unique = true, length = 190)
    private String email;

    @Column(name = "password")
    private String password;

    @Column(name = "display_name", length = 120)
    private String displayName;

    @Column(name = "avatar", length = 255)
    private String avatar;

    @Builder.Default
    @Column(name = "points", nullable = false)
    private Integer points = 0;

    @Builder.Default
    @Column(name = "role", nullable = false)
    private String role = "ROLE_USER";
}

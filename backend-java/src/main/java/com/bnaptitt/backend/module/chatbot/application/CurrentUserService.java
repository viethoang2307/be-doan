package com.bnaptitt.backend.module.chatbot.application;

import com.bnaptitt.backend.global.exception.ApiException;
import com.bnaptitt.backend.module.user.entity.UserEntity;
import com.bnaptitt.backend.module.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

/** Resolves the authenticated user at the application boundary. */
@Service
@RequiredArgsConstructor
public class CurrentUserService {

    private final UserRepository userRepository;

    public UserEntity requireCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            throw new ApiException("Bạn cần đăng nhập để sử dụng chatbot", HttpStatus.UNAUTHORIZED);
        }

        return userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new ApiException("Không tìm thấy user hiện tại", HttpStatus.UNAUTHORIZED));
    }
}

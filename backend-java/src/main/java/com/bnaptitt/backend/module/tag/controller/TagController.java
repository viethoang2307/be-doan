package com.bnaptitt.backend.module.tag.controller;

import com.bnaptitt.backend.global.response.ApiResponse;
import com.bnaptitt.backend.module.tag.entity.TagEntity;
import com.bnaptitt.backend.module.tag.service.TagService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/tags")
@RequiredArgsConstructor
@Tag(name = "Tag Management", description = "APIs quản lý danh mục Tag")
public class TagController {

    private final TagService tagService;

    @GetMapping
    @Operation(summary = "Lấy tất cả danh sách Tag")
    public ApiResponse<List<TagEntity>> getAllTags() {
        return ApiResponse.success(tagService.getAllTags());
    }

    @PostMapping
    @Operation(summary = "Tạo Tag mới")
    public ApiResponse<TagEntity> createTag(@RequestParam String name) {
        return ApiResponse.success("Tạo Tag thành công", tagService.createTag(name));
    }
}

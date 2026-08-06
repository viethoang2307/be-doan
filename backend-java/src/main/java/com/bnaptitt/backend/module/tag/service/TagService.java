package com.bnaptitt.backend.module.tag.service;

import com.bnaptitt.backend.module.tag.entity.TagEntity;
import com.bnaptitt.backend.module.tag.repository.TagRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class TagService {

    private final TagRepository tagRepository;

    public List<TagEntity> getAllTags() {
        return tagRepository.findAll();
    }

    public TagEntity createTag(String name) {
        return tagRepository.findByName(name)
                .orElseGet(() -> tagRepository.save(TagEntity.builder().name(name).build()));
    }
}

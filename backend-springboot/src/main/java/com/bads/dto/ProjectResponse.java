package com.bads.dto;

import com.bads.model.Project;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.time.Instant;

public record ProjectResponse(
    Long id,
    String name,
    String templateId,
    Instant updatedAt,
    JsonNode content
) {
    public static ProjectResponse from(Project project, ObjectMapper mapper) {
        try {
            return new ProjectResponse(
                project.getId(),
                project.getName(),
                project.getTemplateId(),
                project.getUpdatedAt(),
                mapper.readTree(project.getContentJson())
            );
        } catch (IOException exception) {
            throw new IllegalStateException("A saved project contains invalid JSON.", exception);
        }
    }
}

package com.bads.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ProjectRequest(
    Long id,
    @NotBlank @Size(max = 100) String name,
    @NotBlank @Size(max = 40) String templateId,
    @NotNull JsonNode content
) {}

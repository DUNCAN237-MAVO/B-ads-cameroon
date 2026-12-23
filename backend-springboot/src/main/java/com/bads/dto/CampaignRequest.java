package com.bads.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CampaignRequest(
    @NotBlank @Size(max = 100) String name,
    @JsonAlias("ad_id")
    @NotNull Long adId,
    @Min(5000) long budget
) {}

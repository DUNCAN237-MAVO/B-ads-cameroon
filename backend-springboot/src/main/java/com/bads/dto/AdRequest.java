package com.bads.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AdRequest(
    @JsonAlias("shop_name")
    @NotBlank @Size(max = 100) String shopName,
    @NotBlank @Size(max = 140) String headline,
    @NotBlank @Size(max = 1000) String description,
    @JsonAlias({"media_url", "image_url"})
    @Size(max = 2048) String image,
    @NotBlank @Size(max = 40) String city,
    @NotBlank @Size(max = 20) String target,
    @NotBlank @Size(max = 24) String whatsapp,
    @Min(5000) long budget
) {}

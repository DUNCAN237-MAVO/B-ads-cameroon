package com.bads.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RejectAdRequest(@NotBlank @Size(max = 500) String reason) {}

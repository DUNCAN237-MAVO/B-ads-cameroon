package com.bads.dto;

import com.bads.model.Role;

public record AuthResponse(String accessToken, String tokenType, String email, Role role) {}

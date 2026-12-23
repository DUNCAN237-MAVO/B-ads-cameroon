package com.bads.controller;

import com.bads.dto.ApiMessage;
import com.bads.dto.AuthRequest;
import com.bads.dto.AuthResponse;
import com.bads.dto.RegisterRequest;
import com.bads.model.Role;
import com.bads.model.User;
import com.bads.repository.UserRepository;
import com.bads.security.JwtService;
import jakarta.validation.Valid;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthController(
        UserRepository users,
        PasswordEncoder passwordEncoder,
        AuthenticationManager authenticationManager,
        JwtService jwtService
    ) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmail(email)) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(new ApiMessage("An account already uses this email."));
        }
        Role role = request.role() == null ? Role.ADVERTISER : Role.valueOf(request.role());
        User user = users.save(new User(email, passwordEncoder.encode(request.password()), role));
        return ResponseEntity.status(HttpStatus.CREATED).body(issueResponse(user));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody AuthRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        try {
            authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, request.password())
            );
        } catch (AuthenticationException exception) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new ApiMessage("Email or password is incorrect."));
        }
        User user = users.findByEmail(email).orElseThrow();
        return ResponseEntity.ok(issueResponse(user));
    }

    private AuthResponse issueResponse(User user) {
        return new AuthResponse(jwtService.issueToken(user.getEmail()), "Bearer", user.getEmail(), user.getRole());
    }
}

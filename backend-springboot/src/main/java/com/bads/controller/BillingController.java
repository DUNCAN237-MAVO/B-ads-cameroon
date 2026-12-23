package com.bads.controller;

import com.bads.dto.EntitlementResponse;
import com.bads.model.User;
import com.bads.repository.UserRepository;
import jakarta.transaction.Transactional;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/billing")
public class BillingController {
    private final UserRepository users;

    public BillingController(UserRepository users) {
        this.users = users;
    }

    @GetMapping("/entitlements")
    public EntitlementResponse entitlements(Authentication authentication) {
        return EntitlementResponse.from(findUser(authentication));
    }

    @PostMapping("/free-export")
    @Transactional
    public EntitlementResponse consumeFreeExport(Authentication authentication) {
        User user = findUser(authentication);
        try {
            user.useFreeExport();
            return EntitlementResponse.from(user);
        } catch (IllegalStateException exception) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, exception.getMessage());
        }
    }

    @PostMapping("/paid-export")
    @Transactional
    public EntitlementResponse consumePaidExport(Authentication authentication) {
        User user = findUser(authentication);
        if ("FREE".equals(user.getPlan())) {
            try {
                user.useExportCredit();
            } catch (IllegalStateException exception) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, exception.getMessage());
            }
        }
        return EntitlementResponse.from(user);
    }

    @GetMapping("/plans")
    public Map<String, Object> plans() {
        return Map.of(
            "currency", "FCFA",
            "free", Map.of("monthlyWatermarkedExports", 1, "price", 0),
            "pro", Map.of("price", 5000, "billingPeriodDays", 30),
            "business", Map.of("price", 15000, "billingPeriodDays", 30)
        );
    }

    private User findUser(Authentication authentication) {
        return users.findByEmail(authentication.getName()).orElseThrow();
    }
}

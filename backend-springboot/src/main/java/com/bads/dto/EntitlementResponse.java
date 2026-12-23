package com.bads.dto;

import com.bads.model.User;
import java.time.Instant;

public record EntitlementResponse(
    String plan,
    Instant planExpiresAt,
    int remainingExports,
    int exportCredits,
    boolean canExportWithoutWatermark,
    boolean templatesUnlocked,
    boolean aiGeneratorUnlocked,
    boolean customLogo
) {
    public static EntitlementResponse from(User user) {
        String plan = user.getPlan();
        return new EntitlementResponse(
            plan,
            user.getPlanExpiresAt(),
            user.getRemainingFreeExports(),
            user.getExportCredits(),
            user.canExportWithoutWatermark(),
            !"FREE".equals(plan),
            !"FREE".equals(plan),
            user.hasCustomLogo()
        );
    }
}

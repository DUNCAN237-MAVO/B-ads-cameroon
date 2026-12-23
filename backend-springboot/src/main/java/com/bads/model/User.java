package com.bads.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.YearMonth;
import java.util.Locale;

@Entity
@Table(name = "app_users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 254)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Role role = Role.ADVERTISER;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(nullable = false, length = 16)
    private String plan = "FREE";

    private Instant planExpiresAt;

    @Column(nullable = false)
    private int exportCredits = 0;

    @Column(nullable = false, length = 7)
    private String freeExportMonth = "";

    @Column(nullable = false)
    private int freeExportsUsedThisMonth = 0;

    protected User() {}

    public User(String email, String passwordHash, Role role) {
        this.email = email.toLowerCase(Locale.ROOT);
        this.passwordHash = passwordHash;
        this.role = role;
    }

    public Long getId() { return id; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public Role getRole() { return role; }
    public Instant getCreatedAt() { return createdAt; }
    public String getPlan() { return isPlanActive() ? plan : "FREE"; }
    public Instant getPlanExpiresAt() { return planExpiresAt; }
    public int getExportCredits() { return exportCredits; }
    public boolean hasCustomLogo() { return "BUSINESS".equals(getPlan()); }

    public boolean isPlanActive() {
        return "PRO".equals(plan) || "BUSINESS".equals(plan)
            ? planExpiresAt != null && planExpiresAt.isAfter(Instant.now())
            : false;
    }

    public int getRemainingFreeExports() {
        if (!"FREE".equals(getPlan())) return -1;
        return YearMonth.now().toString().equals(freeExportMonth)
            ? Math.max(0, 1 - freeExportsUsedThisMonth)
            : 1;
    }

    public boolean canExportWithoutWatermark() {
        return !"FREE".equals(getPlan()) || exportCredits > 0;
    }

    public void useFreeExport() {
        String month = YearMonth.now().toString();
        if (!month.equals(freeExportMonth)) {
            freeExportMonth = month;
            freeExportsUsedThisMonth = 0;
        }
        if (!"FREE".equals(getPlan()) || freeExportsUsedThisMonth >= 1) {
            throw new IllegalStateException("The monthly free export is not available.");
        }
        freeExportsUsedThisMonth++;
    }

    public void grantExportCredits(int quantity) {
        if (quantity < 1) throw new IllegalArgumentException("Export credits must be positive.");
        exportCredits += quantity;
    }

    public void activatePlan(String nextPlan, Instant expiresAt) {
        this.plan = nextPlan;
        this.planExpiresAt = expiresAt;
    }

    public void useExportCredit() {
        if (exportCredits < 1) throw new IllegalStateException("No paid export credits are available.");
        exportCredits--;
    }
}

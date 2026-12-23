package com.bads.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "ads")
public class Ad {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String shopName;

    @Column(nullable = false, length = 140)
    private String headline;

    @Column(nullable = false, length = 1000)
    private String description;

    @Column(length = 2048)
    private String mediaUrl = "";

    @Column(nullable = false, length = 40)
    private String city;

    @Column(nullable = false, length = 20)
    private String target = "All";

    @Column(nullable = false, length = 24)
    private String whatsapp;

    @Column(nullable = false)
    private long budget;

    @Column(nullable = false)
    private long spent = 0;

    @Column(nullable = false)
    private long views = 0;

    @Column(nullable = false)
    private long clicks = 0;

    @Column(nullable = false)
    private long whatsappClicks = 0;

    @Column(nullable = false)
    private long boostReachGoal = 0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AdStatus status = AdStatus.PENDING;

    @Column(length = 500)
    private String rejectionReason;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected Ad() {}

    public Ad(String shopName, String headline, String description, String mediaUrl, String city,
              String target, String whatsapp, long budget, User owner) {
        this.shopName = shopName;
        this.headline = headline;
        this.description = description;
        this.mediaUrl = mediaUrl == null ? "" : mediaUrl;
        this.city = city;
        this.target = target;
        this.whatsapp = whatsapp;
        this.budget = budget;
        this.owner = owner;
    }

    public Long getId() { return id; }
    public String getShopName() { return shopName; }
    public String getHeadline() { return headline; }
    public String getDescription() { return description; }
    public String getMediaUrl() { return mediaUrl; }
    public String getCity() { return city; }
    public String getTarget() { return target; }
    public String getWhatsapp() { return whatsapp; }
    public long getBudget() { return budget; }
    public long getSpent() { return spent; }
    public long getViews() { return views; }
    public long getClicks() { return clicks; }
    public long getWhatsappClicks() { return whatsappClicks; }
    public long getBoostReachGoal() { return boostReachGoal; }
    public AdStatus getStatus() { return status; }
    public String getRejectionReason() { return rejectionReason; }
    public User getOwner() { return owner; }
    public Instant getCreatedAt() { return createdAt; }

    public void approve() {
        this.status = AdStatus.ACTIVE;
        this.rejectionReason = null;
    }

    public void reject(String reason) {
        this.status = AdStatus.REJECTED;
        this.rejectionReason = reason;
    }

    public void addBoostReachGoal(long people) {
        if (people < 1) throw new IllegalArgumentException("Boost reach goal must be positive.");
        this.boostReachGoal += people;
    }
}

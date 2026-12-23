package com.bads.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "campaigns")
public class Campaign {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false)
    private long budget;

    @Column(nullable = false, length = 20)
    private String status = "DRAFT";

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ad_id", nullable = false)
    private Ad ad;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected Campaign() {}

    public Campaign(String name, long budget, User owner, Ad ad) {
        this.name = name;
        this.budget = budget;
        this.owner = owner;
        this.ad = ad;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public long getBudget() { return budget; }
    public String getStatus() { return status; }
    public User getOwner() { return owner; }
    public Ad getAd() { return ad; }
    public Instant getCreatedAt() { return createdAt; }

    public void markPaid() {
        this.status = "PAID_PENDING_REVIEW";
    }
}

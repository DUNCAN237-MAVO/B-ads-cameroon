package com.bads.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
    name = "payments",
    uniqueConstraints = @UniqueConstraint(name = "uk_payment_idempotency_key", columnNames = "idempotency_key")
)
public class Payment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "campaign_id")
    private Campaign campaign;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ad_id")
    private Ad ad;

    @Column(nullable = false)
    private long amount;

    @Column(nullable = false, length = 24)
    private String phoneNumber;

    @Column(nullable = false, length = 32)
    private String provider = "MTN_MOMO_SANDBOX";

    @Column(nullable = false, length = 40)
    private String purchaseType;

    @Column(nullable = false, length = 120)
    private String productName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private PaymentStatus status = PaymentStatus.PENDING;

    @Column(nullable = false, unique = true, length = 80)
    private String sandboxReference;

    @Column(unique = true, length = 80)
    private String idempotencyKey;

    @Column(length = 100)
    private String transactionId;

    @Column(columnDefinition = "bytea")
    private byte[] receiptPdf;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected Payment() {}

    public Payment(
        User user,
        Campaign campaign,
        Ad ad,
        long amount,
        String phoneNumber,
        String purchaseType,
        String productName,
        String sandboxReference,
        String idempotencyKey
    ) {
        this.user = user;
        this.campaign = campaign;
        this.ad = ad;
        this.amount = amount;
        this.phoneNumber = phoneNumber;
        this.purchaseType = purchaseType;
        this.productName = productName;
        this.sandboxReference = sandboxReference;
        this.idempotencyKey = idempotencyKey;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public Campaign getCampaign() { return campaign; }
    public Ad getAd() { return ad; }
    public long getAmount() { return amount; }
    public String getPhoneNumber() { return phoneNumber; }
    public String getProvider() { return provider; }
    public String getPurchaseType() { return purchaseType; }
    public String getProductName() { return productName; }
    public PaymentStatus getStatus() { return status; }
    public String getSandboxReference() { return sandboxReference; }
    public String getIdempotencyKey() { return idempotencyKey; }
    public String getTransactionId() { return transactionId; }
    public byte[] getReceiptPdf() { return receiptPdf; }
    public Instant getCreatedAt() { return createdAt; }

    public void markSuccessful(String providerTransactionId) {
        this.status = PaymentStatus.SUCCESSFUL;
        this.transactionId = providerTransactionId == null || providerTransactionId.isBlank()
            ? this.sandboxReference
            : providerTransactionId;
    }

    public void markFailed() {
        this.status = PaymentStatus.FAILED;
    }

    public void setReceiptPdf(byte[] receiptPdf) {
        this.receiptPdf = receiptPdf;
    }
}

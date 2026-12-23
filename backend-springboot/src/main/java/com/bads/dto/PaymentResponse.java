package com.bads.dto;

import com.bads.model.Payment;
import com.bads.model.PaymentStatus;
import java.time.Instant;

public record PaymentResponse(
    Long id,
    long campaignId,
    long amount,
    String currency,
    String provider,
    PaymentStatus status,
    String sandboxReference,
    String transactionId,
    String purchaseType,
    String productName,
    String message,
    Instant createdAt
) {
    public static PaymentResponse from(Payment payment) {
        return new PaymentResponse(
            payment.getId(),
            payment.getCampaign() == null ? 0 : payment.getCampaign().getId(),
            payment.getAmount(),
            "FCFA",
            payment.getProvider(),
            payment.getStatus(),
            payment.getSandboxReference(),
            payment.getTransactionId(),
            payment.getPurchaseType(),
            payment.getProductName(),
            payment.getStatus() == PaymentStatus.SUCCESSFUL
                ? "MTN MoMo sandbox payment confirmed."
                : "MTN MoMo sandbox request submitted. No live money is charged.",
            payment.getCreatedAt()
        );
    }
}

package com.bads.service;

import com.bads.model.Ad;
import com.bads.model.Campaign;
import com.bads.model.Payment;
import com.bads.model.PaymentStatus;
import com.bads.model.User;
import com.bads.repository.AdRepository;
import com.bads.repository.CampaignRepository;
import com.bads.repository.PaymentRepository;
import com.bads.repository.UserRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BillingService {
    private final PaymentRepository payments;
    private final UserRepository users;
    private final CampaignRepository campaigns;
    private final AdRepository ads;
    private final ReceiptPdfService receipts;

    public BillingService(
        PaymentRepository payments,
        UserRepository users,
        CampaignRepository campaigns,
        AdRepository ads,
        ReceiptPdfService receipts
    ) {
        this.payments = payments;
        this.users = users;
        this.campaigns = campaigns;
        this.ads = ads;
        this.receipts = receipts;
    }

    @Transactional
    public Payment confirm(Payment payment, String transactionId) {
        Payment current = payments.findByIdForUpdate(payment.getId()).orElseThrow();
        if (current.getStatus() == PaymentStatus.SUCCESSFUL) return current;
        current.markSuccessful(transactionId);
        User user = users.findById(current.getUser().getId()).orElseThrow();
        switch (current.getPurchaseType()) {
            case "EXPORT_SINGLE" -> user.grantExportCredits(1);
            case "EXPORT_PACK" -> user.grantExportCredits(3);
            case "PRO_SUBSCRIPTION" -> user.activatePlan("PRO", expiryFrom(user));
            case "BUSINESS_SUBSCRIPTION" -> user.activatePlan("BUSINESS", expiryFrom(user));
            case "BOOST_1000" -> addBoost(current, 1000);
            case "BOOST_3000" -> addBoost(current, 3000);
            case "AD_CAMPAIGN" -> activateCampaign(current);
            default -> throw new IllegalStateException("Unsupported payment purchase type.");
        }
        current.setReceiptPdf(receipts.create(current));
        return payments.save(current);
    }

    private Instant expiryFrom(User user) {
        Instant now = Instant.now();
        Instant currentExpiry = user.getPlanExpiresAt();
        return (currentExpiry != null && currentExpiry.isAfter(now) ? currentExpiry : now).plus(30, ChronoUnit.DAYS);
    }

    private void addBoost(Payment payment, long reach) {
        Ad ad = payment.getCampaign() != null
            ? payment.getCampaign().getAd()
            : ads.findById(payment.getAd().getId()).orElseThrow();
        ad.addBoostReachGoal(reach);
        ads.save(ad);
    }

    private void activateCampaign(Payment payment) {
        Campaign campaign = payment.getCampaign();
        if (campaign == null) throw new IllegalStateException("A campaign payment must reference a campaign.");
        campaign.markPaid();
        campaigns.save(campaign);
    }
}

package com.bads.controller;

import com.bads.dto.ApiMessage;
import com.bads.dto.PaymentRequest;
import com.bads.dto.PaymentResponse;
import com.bads.model.Ad;
import com.bads.model.AdStatus;
import com.bads.model.Campaign;
import com.bads.model.Payment;
import com.bads.model.PaymentStatus;
import com.bads.model.User;
import com.bads.repository.AdRepository;
import com.bads.repository.CampaignRepository;
import com.bads.repository.PaymentRepository;
import com.bads.repository.UserRepository;
import com.bads.service.BillingService;
import com.bads.service.MomoSandboxException;
import com.bads.service.MtnMomoSandboxClient;
import com.bads.service.PurchaseCatalog;
import com.bads.service.ReceiptPdfService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {
    private static final List<Long> CAMPAIGN_BUDGETS = List.of(5000L, 10000L, 20000L);

    private final CampaignRepository campaigns;
    private final AdRepository ads;
    private final PaymentRepository payments;
    private final UserRepository users;
    private final MtnMomoSandboxClient momo;
    private final BillingService billing;
    private final PurchaseCatalog catalog;
    private final ReceiptPdfService receipts;

    public PaymentController(
        CampaignRepository campaigns,
        AdRepository ads,
        PaymentRepository payments,
        UserRepository users,
        MtnMomoSandboxClient momo,
        BillingService billing,
        PurchaseCatalog catalog,
        ReceiptPdfService receipts
    ) {
        this.campaigns = campaigns;
        this.ads = ads;
        this.payments = payments;
        this.users = users;
        this.momo = momo;
        this.billing = billing;
        this.catalog = catalog;
        this.receipts = receipts;
    }

    @PostMapping("/momo")
    public ResponseEntity<?> createMomoSandboxPayment(
        @Valid @RequestBody PaymentRequest request,
        Authentication authentication
    ) {
        try {
            momo.assertSandboxConfigured();
        } catch (MomoSandboxException exception) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(new ApiMessage(
                    "MTN MoMo sandbox payments are unavailable. On the Render API service, set "
                        + "MOMO_ENVIRONMENT=sandbox, MOMO_BASE_URL=https://sandbox.momodeveloper.mtn.com, "
                        + "MOMO_SUBSCRIPTION_KEY, MOMO_API_USER and MOMO_API_KEY, then redeploy. "
                        + "No real money is charged."
                ));
        }

        User user = users.findByEmail(authentication.getName()).orElseThrow();
        String purchaseType = request.purchaseType() == null ? "AD_CAMPAIGN" : request.purchaseType();
        Campaign campaign = null;
        Ad ad = null;
        long amount;
        String productName;

        if ("AD_CAMPAIGN".equals(purchaseType)) {
            campaign = campaigns.findByIdAndOwnerEmail(request.campaignId(), user.getEmail()).orElse(null);
            if (campaign == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ApiMessage("Campaign not found."));
            }
            if (!CAMPAIGN_BUDGETS.contains(request.amount()) || request.amount() != campaign.getBudget()) {
                return ResponseEntity.badRequest().body(new ApiMessage("Pay the selected campaign budget: 5,000, 10,000, or 20,000 FCFA."));
            }
            amount = campaign.getBudget();
            productName = "Ad campaign · " + campaign.getName();
            ad = campaign.getAd();
        } else {
            PurchaseCatalog.Item product = catalog.find(purchaseType);
            if (product == null) {
                return ResponseEntity.badRequest().body(new ApiMessage("Choose a supported B-ADS purchase."));
            }
            amount = product.amount();
            productName = product.productName();
            if (purchaseType.startsWith("BOOST_")) {
                if (request.adId() == null) {
                    return ResponseEntity.badRequest().body(new ApiMessage("Choose an ad to boost."));
                }
                ad = ads.findById(request.adId()).orElse(null);
                if (ad == null || !ad.getOwner().getId().equals(user.getId())) {
                    return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ApiMessage("Your ad was not found."));
                }
                if (ad.getStatus() != AdStatus.ACTIVE) {
                    return ResponseEntity.badRequest().body(new ApiMessage("Only an approved active ad can be boosted."));
                }
            }
        }

        var existing = payments.findByIdempotencyKey(request.idempotencyKey());
        if (existing.isPresent()) {
            Payment old = existing.get();
            boolean sameCampaign = old.getCampaign() == null
                ? campaign == null
                : campaign != null && old.getCampaign().getId().equals(campaign.getId());
            boolean sameAd = old.getAd() == null
                ? ad == null
                : ad != null && old.getAd().getId().equals(ad.getId());
            if (!old.getUser().getId().equals(user.getId())
                || !old.getPurchaseType().equals(purchaseType)
                || old.getAmount() != amount
                || !old.getPhoneNumber().equals(request.phoneNumber().trim())
                || !sameCampaign
                || !sameAd) {
                return ResponseEntity.status(HttpStatus.CONFLICT).body(new ApiMessage("This payment key was already used."));
            }
            return ResponseEntity.ok(PaymentResponse.from(old));
        }

        Payment payment = payments.saveAndFlush(new Payment(
            user,
            campaign,
            ad,
            amount,
            request.phoneNumber().trim(),
            purchaseType,
            productName,
            UUID.randomUUID().toString().replace("-", ""),
            request.idempotencyKey()
        ));
        try {
            momo.requestToPay(payment);
            return ResponseEntity.status(HttpStatus.CREATED).body(PaymentResponse.from(payment));
        } catch (MomoSandboxException exception) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                .body(new ApiMessage("MTN MoMo sandbox did not confirm the request. Check transaction history before retrying."));
        }
    }

    @GetMapping
    public List<PaymentResponse> listMine(Authentication authentication) {
        return payments.findByUserEmailOrderByCreatedAtDesc(authentication.getName())
            .stream().map(PaymentResponse::from).toList();
    }

    @GetMapping("/{id}/status")
    public ResponseEntity<?> status(@PathVariable Long id, Authentication authentication) {
        Payment payment = payments.findByIdAndUserEmail(id, authentication.getName()).orElse(null);
        if (payment == null) return ResponseEntity.notFound().build();
        if (payment.getStatus() != PaymentStatus.PENDING) {
            return ResponseEntity.ok(PaymentResponse.from(payment));
        }
        try {
            MtnMomoSandboxClient.ProviderStatus status = momo.getStatus(payment.getSandboxReference());
            String normalizedStatus = status.status().toUpperCase(Locale.ROOT);
            if ("SUCCESSFUL".equals(normalizedStatus)) {
                payment = billing.confirm(payment, status.transactionId());
            } else if ("FAILED".equals(normalizedStatus) || "REJECTED".equals(normalizedStatus)) {
                payment.markFailed();
                payment = payments.save(payment);
            }
            return ResponseEntity.ok(PaymentResponse.from(payment));
        } catch (MomoSandboxException exception) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                .body(new ApiMessage("MTN MoMo sandbox status is temporarily unavailable."));
        }
    }

    @GetMapping("/{id}/receipt.pdf")
    public ResponseEntity<?> receipt(@PathVariable Long id, Authentication authentication) {
        Payment payment = payments.findByIdAndUserEmail(id, authentication.getName()).orElse(null);
        if (payment == null) return ResponseEntity.notFound().build();
        if (payment.getStatus() != PaymentStatus.SUCCESSFUL) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ApiMessage("A receipt is available after the MTN MoMo sandbox confirms payment."));
        }
        byte[] pdf = payment.getReceiptPdf() == null ? receipts.create(payment) : payment.getReceiptPdf();
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.attachment().filename("b-ads-receipt-" + payment.getId() + ".pdf").build());
        return new ResponseEntity<>(pdf, headers, HttpStatus.OK);
    }
}

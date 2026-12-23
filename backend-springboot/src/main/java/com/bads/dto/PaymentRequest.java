package com.bads.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record PaymentRequest(
    @JsonAlias("campaign_id")
    Long campaignId,
    @JsonAlias("ad_id")
    Long adId,
    @JsonAlias("purchase_type")
    @Pattern(regexp = "EXPORT_SINGLE|EXPORT_PACK|PRO_SUBSCRIPTION|BUSINESS_SUBSCRIPTION|BOOST_1000|BOOST_3000") String purchaseType,
    Long amount,
    @JsonAlias("phone_number")
    @NotBlank @Size(min = 8, max = 24) @Pattern(regexp = "[+0-9 ()-]+") String phoneNumber,
    @JsonAlias("idempotency_key")
    @NotBlank @Size(min = 16, max = 80) String idempotencyKey
) {}

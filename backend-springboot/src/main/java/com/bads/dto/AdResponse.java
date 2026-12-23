package com.bads.dto;

import com.bads.model.Ad;
import com.bads.model.AdStatus;
import java.time.Instant;

public record AdResponse(
    Long id,
    String shopName,
    String headline,
    String description,
    String image,
    String city,
    String target,
    String whatsapp,
    long budget,
    long spent,
    long views,
    long clicks,
    long whatsappClicks,
    AdStatus status,
    String rejectionReason,
    Instant createdAt
) {
    public static AdResponse from(Ad ad) {
        return new AdResponse(
            ad.getId(), ad.getShopName(), ad.getHeadline(), ad.getDescription(), ad.getMediaUrl(),
            ad.getCity(), ad.getTarget(), ad.getWhatsapp(), ad.getBudget(), ad.getSpent(),
            ad.getViews(), ad.getClicks(), ad.getWhatsappClicks(), ad.getStatus(),
            ad.getRejectionReason(), ad.getCreatedAt()
        );
    }
}

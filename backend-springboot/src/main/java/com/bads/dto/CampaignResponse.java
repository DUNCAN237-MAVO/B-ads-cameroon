package com.bads.dto;

import com.bads.model.Campaign;
import java.time.Instant;

public record CampaignResponse(
    Long id,
    String name,
    Long adId,
    String adHeadline,
    long budget,
    String status,
    Instant createdAt
) {
    public static CampaignResponse from(Campaign campaign) {
        return new CampaignResponse(
            campaign.getId(), campaign.getName(), campaign.getAd().getId(),
            campaign.getAd().getHeadline(), campaign.getBudget(),
            campaign.getStatus(), campaign.getCreatedAt()
        );
    }
}

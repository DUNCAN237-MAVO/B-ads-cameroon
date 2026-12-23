package com.bads.controller;

import com.bads.dto.ApiMessage;
import com.bads.dto.CampaignRequest;
import com.bads.dto.CampaignResponse;
import com.bads.model.Ad;
import com.bads.model.Campaign;
import com.bads.model.User;
import com.bads.repository.AdRepository;
import com.bads.repository.CampaignRepository;
import com.bads.repository.UserRepository;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/campaigns")
public class CampaignController {
    private final CampaignRepository campaigns;
    private final AdRepository ads;
    private final UserRepository users;

    public CampaignController(CampaignRepository campaigns, AdRepository ads, UserRepository users) {
        this.campaigns = campaigns;
        this.ads = ads;
        this.users = users;
    }

    @GetMapping
    public List<CampaignResponse> listMine(Authentication authentication) {
        return campaigns.findByOwnerEmailOrderByCreatedAtDesc(authentication.getName())
            .stream().map(CampaignResponse::from).toList();
    }

    @PostMapping
    public ResponseEntity<?> createCampaign(
        @Valid @RequestBody CampaignRequest request,
        Authentication authentication
    ) {
        User owner = users.findByEmail(authentication.getName()).orElseThrow();
        Ad ad = ads.findById(request.adId()).orElse(null);
        if (ad == null) return ResponseEntity.notFound().build();
        if (!ad.getOwner().getId().equals(owner.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new ApiMessage("You can only campaign your own ads."));
        }
        if (request.budget() > ad.getBudget()) {
            return ResponseEntity.badRequest().body(new ApiMessage("Campaign budget cannot exceed the ad budget."));
        }
        Campaign campaign = campaigns.save(new Campaign(request.name().trim(), request.budget(), owner, ad));
        return ResponseEntity.status(HttpStatus.CREATED).body(CampaignResponse.from(campaign));
    }
}

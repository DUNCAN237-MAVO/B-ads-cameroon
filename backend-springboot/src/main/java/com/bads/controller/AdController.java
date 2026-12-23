package com.bads.controller;

import com.bads.dto.AdRequest;
import com.bads.dto.AdResponse;
import com.bads.dto.ApiMessage;
import com.bads.dto.RejectAdRequest;
import com.bads.model.Ad;
import com.bads.model.AdStatus;
import com.bads.model.User;
import com.bads.repository.AdRepository;
import com.bads.repository.UserRepository;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ads")
public class AdController {
    private static final List<Long> ALLOWED_BUDGETS = List.of(5000L, 10000L, 20000L);
    private static final List<String> ALLOWED_CITIES = List.of("Buea", "Douala", "Yaounde", "All Cameroon");
    private static final List<String> ALLOWED_TARGETS = List.of("All", "Men", "Women");

    private final AdRepository ads;
    private final UserRepository users;

    public AdController(AdRepository ads, UserRepository users) {
        this.ads = ads;
        this.users = users;
    }

    @GetMapping
    public List<AdResponse> listAds() {
        return ads.findByStatusOrderByCreatedAtDesc(AdStatus.ACTIVE).stream().map(AdResponse::from).toList();
    }

    @GetMapping("/admin")
    public List<AdResponse> allAdsForReview() {
        return ads.findAllByOrderByCreatedAtDesc().stream().map(AdResponse::from).toList();
    }

    @GetMapping("/mine")
    public List<AdResponse> myAds(Authentication authentication) {
        return ads.findByOwnerEmailOrderByCreatedAtDesc(authentication.getName())
            .stream().map(AdResponse::from).toList();
    }

    @PostMapping
    public ResponseEntity<?> createAd(@Valid @RequestBody AdRequest request, Authentication authentication) {
        if (!ALLOWED_BUDGETS.contains(request.budget())) {
            return ResponseEntity.badRequest().body(new ApiMessage("Budget must be 5,000, 10,000, or 20,000 FCFA."));
        }
        if (!ALLOWED_CITIES.contains(request.city())) {
            return ResponseEntity.badRequest().body(new ApiMessage("Choose a supported Cameroon target city."));
        }
        if (!ALLOWED_TARGETS.contains(request.target())) {
            return ResponseEntity.badRequest().body(new ApiMessage("Audience must be All, Men, or Women."));
        }
        User owner = users.findByEmail(authentication.getName()).orElseThrow();
        Ad ad = ads.save(new Ad(
            request.shopName().trim(), request.headline().trim(), request.description().trim(),
            request.image(), request.city(), request.target(), request.whatsapp().trim(),
            request.budget(), owner
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(AdResponse.from(ad));
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<?> approveAd(@PathVariable Long id) {
        Optional<Ad> result = ads.findById(id);
        if (result.isEmpty()) return ResponseEntity.notFound().build();
        Ad ad = result.get();
        ad.approve();
        return ResponseEntity.ok(AdResponse.from(ads.save(ad)));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<?> rejectAd(@PathVariable Long id, @Valid @RequestBody RejectAdRequest request) {
        Optional<Ad> result = ads.findById(id);
        if (result.isEmpty()) return ResponseEntity.notFound().build();
        Ad ad = result.get();
        ad.reject(request.reason().trim());
        return ResponseEntity.ok(AdResponse.from(ads.save(ad)));
    }
}

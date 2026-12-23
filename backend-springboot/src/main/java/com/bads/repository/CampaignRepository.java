package com.bads.repository;

import com.bads.model.Campaign;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CampaignRepository extends JpaRepository<Campaign, Long> {
    @EntityGraph(attributePaths = {"ad", "owner"})
    List<Campaign> findByOwnerEmailOrderByCreatedAtDesc(String email);

    @EntityGraph(attributePaths = {"ad", "owner"})
    Optional<Campaign> findByIdAndOwnerEmail(Long id, String email);
}

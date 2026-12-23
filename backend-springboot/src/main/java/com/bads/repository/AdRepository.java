package com.bads.repository;

import com.bads.model.Ad;
import com.bads.model.AdStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AdRepository extends JpaRepository<Ad, Long> {
    @EntityGraph(attributePaths = "owner")
    List<Ad> findByStatusOrderByCreatedAtDesc(AdStatus status);

    @EntityGraph(attributePaths = "owner")
    List<Ad> findByOwnerEmailOrderByCreatedAtDesc(String email);

    @EntityGraph(attributePaths = "owner")
    List<Ad> findAllByOrderByCreatedAtDesc();

    @Override
    @EntityGraph(attributePaths = "owner")
    Optional<Ad> findById(Long id);
}

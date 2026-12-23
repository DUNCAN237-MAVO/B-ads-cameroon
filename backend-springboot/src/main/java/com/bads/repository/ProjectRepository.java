package com.bads.repository;

import com.bads.model.Project;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findByOwnerEmailOrderByUpdatedAtDesc(String email);
    Optional<Project> findByIdAndOwnerEmail(Long id, String email);
}

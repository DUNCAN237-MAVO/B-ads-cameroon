package com.bads.controller;

import com.bads.dto.ProjectRequest;
import com.bads.dto.ProjectResponse;
import com.bads.model.Project;
import com.bads.model.User;
import com.bads.repository.ProjectRepository;
import com.bads.repository.UserRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {
    private static final int MAX_PROJECT_JSON_CHARS = 25_000_000;

    private final ProjectRepository projects;
    private final UserRepository users;
    private final ObjectMapper objectMapper;

    public ProjectController(ProjectRepository projects, UserRepository users, ObjectMapper objectMapper) {
        this.projects = projects;
        this.users = users;
        this.objectMapper = objectMapper;
    }

    @GetMapping
    public List<ProjectResponse> listMine(Authentication authentication) {
        return projects.findByOwnerEmailOrderByUpdatedAtDesc(authentication.getName())
            .stream().map(project -> ProjectResponse.from(project, objectMapper)).toList();
    }

    @PostMapping
    public ProjectResponse save(@Valid @RequestBody ProjectRequest request, Authentication authentication) {
        String content = request.content().toString();
        if (content.length() > MAX_PROJECT_JSON_CHARS) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Project media exceeds the 18 MB storage limit.");
        }
        User owner = users.findByEmail(authentication.getName()).orElseThrow();
        Project project;
        if (request.id() != null) {
            project = projects.findByIdAndOwnerEmail(request.id(), authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found."));
            project.update(request.name().trim(), request.templateId().trim(), content);
        } else {
            project = new Project(request.name().trim(), request.templateId().trim(), content, owner);
        }
        return ProjectResponse.from(projects.save(project), objectMapper);
    }
}

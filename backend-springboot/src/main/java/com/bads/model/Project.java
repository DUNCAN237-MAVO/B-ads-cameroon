package com.bads.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "studio_projects")
public class Project {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 40)
    private String templateId;

    @Column(nullable = false, columnDefinition = "text")
    private String contentJson;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    protected Project() {}

    public Project(String name, String templateId, String contentJson, User owner) {
        this.name = name;
        this.templateId = templateId;
        this.contentJson = contentJson;
        this.owner = owner;
    }

    public void update(String nextName, String nextTemplate, String nextContent) {
        this.name = nextName;
        this.templateId = nextTemplate;
        this.contentJson = nextContent;
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getTemplateId() { return templateId; }
    public String getContentJson() { return contentJson; }
    public User getOwner() { return owner; }
    public Instant getUpdatedAt() { return updatedAt; }
}

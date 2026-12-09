package com.alirayo.jobflow.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "job_application")
public class JobApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String company;

    @Column(nullable = false)
    private String role;

    private String source;
    @Column(name = "offer_url")
    private String offerUrl;
    private String location;
    private String salary;

    @Column(name = "match_score")
    private Integer matchScore;

    @Column(name = "match_notes")
    private String matchNotes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ApplicationStatus status = ApplicationStatus.POR_POSTULAR;

    @Column(name = "cv_sent")
    private String cvSent;

    @Column(name = "applied_at")
    private LocalDate appliedAt;

    @Column(name = "next_action")
    private String nextAction;

    /** Por qué no se postuló automáticamente (login, cédula, inglés, formulario externo...). */
    @Column(name = "not_applied_reason")
    private String notAppliedReason;

    /** Palabras o dominios separados por coma para asociar correos (ej. "nequi,buk.co"). */
    @Column(name = "email_matchers")
    private String emailMatchers;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    void touch() {
        updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getCompany() { return company; }
    public void setCompany(String company) { this.company = company; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getOfferUrl() { return offerUrl; }
    public void setOfferUrl(String offerUrl) { this.offerUrl = offerUrl; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getSalary() { return salary; }
    public void setSalary(String salary) { this.salary = salary; }
    public Integer getMatchScore() { return matchScore; }
    public void setMatchScore(Integer matchScore) { this.matchScore = matchScore; }
    public String getMatchNotes() { return matchNotes; }
    public void setMatchNotes(String matchNotes) { this.matchNotes = matchNotes; }
    public ApplicationStatus getStatus() { return status; }
    public void setStatus(ApplicationStatus status) { this.status = status; }
    public String getCvSent() { return cvSent; }
    public void setCvSent(String cvSent) { this.cvSent = cvSent; }
    public LocalDate getAppliedAt() { return appliedAt; }
    public void setAppliedAt(LocalDate appliedAt) { this.appliedAt = appliedAt; }
    public String getNextAction() { return nextAction; }
    public void setNextAction(String nextAction) { this.nextAction = nextAction; }
    public String getNotAppliedReason() { return notAppliedReason; }
    public void setNotAppliedReason(String notAppliedReason) { this.notAppliedReason = notAppliedReason; }
    public String getEmailMatchers() { return emailMatchers; }
    public void setEmailMatchers(String emailMatchers) { this.emailMatchers = emailMatchers; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}

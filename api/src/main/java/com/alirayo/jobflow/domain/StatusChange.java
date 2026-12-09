package com.alirayo.jobflow.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "status_change")
public class StatusChange {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "application_id")
    private JobApplication application;

    @Enumerated(EnumType.STRING)
    @Column(name = "from_status")
    private ApplicationStatus fromStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "to_status", nullable = false)
    private ApplicationStatus toStatus;

    @Column(name = "changed_at", nullable = false)
    private Instant changedAt = Instant.now();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ChangeOrigin origin;

    private String note;

    protected StatusChange() {}

    public StatusChange(JobApplication application, ApplicationStatus from, ApplicationStatus to,
                        ChangeOrigin origin, String note) {
        this.application = application;
        this.fromStatus = from;
        this.toStatus = to;
        this.origin = origin;
        this.note = note;
    }

    public Long getId() { return id; }
    public ApplicationStatus getFromStatus() { return fromStatus; }
    public ApplicationStatus getToStatus() { return toStatus; }
    public Instant getChangedAt() { return changedAt; }
    public ChangeOrigin getOrigin() { return origin; }
    public String getNote() { return note; }
}

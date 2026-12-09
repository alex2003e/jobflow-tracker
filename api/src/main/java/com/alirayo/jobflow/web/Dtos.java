package com.alirayo.jobflow.web;

import com.alirayo.jobflow.domain.*;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class Dtos {
    private Dtos() {}

    public record ApplicationView(Long id, String company, String role, String source, String offerUrl,
                                  String location, String salary, Integer matchScore, String matchNotes,
                                  ApplicationStatus status, String cvSent, LocalDate appliedAt, String nextAction,
                                  String notAppliedReason, String emailMatchers, Instant updatedAt) {
        public static ApplicationView of(JobApplication a) {
            return new ApplicationView(a.getId(), a.getCompany(), a.getRole(), a.getSource(), a.getOfferUrl(),
                a.getLocation(), a.getSalary(), a.getMatchScore(), a.getMatchNotes(), a.getStatus(), a.getCvSent(),
                a.getAppliedAt(), a.getNextAction(), a.getNotAppliedReason(), a.getEmailMatchers(), a.getUpdatedAt());
        }
    }

    public record EmailView(Long id, Long applicationId, String gmailMessageId, String threadId, String sender,
                            String subject, String snippet, Instant receivedAt, EmailKind kind, boolean actionRequired) {
        public static EmailView of(EmailEvent e) {
            return new EmailView(e.getId(), e.getApplication() == null ? null : e.getApplication().getId(),
                e.getGmailMessageId(), e.getThreadId(), e.getSender(), e.getSubject(), e.getSnippet(),
                e.getReceivedAt(), e.getKind(), e.isActionRequired());
        }
    }

    public record HistoryView(ApplicationStatus from, ApplicationStatus to, Instant at, ChangeOrigin origin, String note) {
        public static HistoryView of(StatusChange c) {
            return new HistoryView(c.getFromStatus(), c.getToStatus(), c.getChangedAt(), c.getOrigin(), c.getNote());
        }
    }

    public record ApplicationDetail(ApplicationView application, List<EmailView> emails, List<HistoryView> history) {}

    public record ApplicationInput(@NotBlank String company, @NotBlank String role, String source, String offerUrl,
                                   String location, String salary, @Min(0) @Max(100) Integer matchScore,
                                   String matchNotes, ApplicationStatus status, String cvSent, LocalDate appliedAt,
                                   String nextAction, String notAppliedReason, String emailMatchers) {}

    /** Actualización parcial: los campos nulos no se tocan. */
    public record ApplicationPatch(String company, String role, String source, String offerUrl, String location,
                                   String salary, @Min(0) @Max(100) Integer matchScore, String matchNotes,
                                   String cvSent, LocalDate appliedAt, String nextAction, String notAppliedReason,
                                   String emailMatchers) {}

    public record StatusInput(@NotNull ApplicationStatus status, String note, ChangeOrigin origin) {}

    public record EmailInput(String gmailMessageId, String threadId, String sender, @NotBlank String subject,
                             String snippet, Instant receivedAt) {}

    public record SyncResult(int scanned, int imported, int matched, int statusChanges, List<String> notes) {}
}

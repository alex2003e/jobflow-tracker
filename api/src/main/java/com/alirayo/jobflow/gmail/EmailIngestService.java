package com.alirayo.jobflow.gmail;

import com.alirayo.jobflow.domain.*;
import com.alirayo.jobflow.repo.EmailEventRepository;
import com.alirayo.jobflow.repo.JobApplicationRepository;
import com.alirayo.jobflow.web.Dtos.EmailInput;
import java.time.Instant;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Registra un correo: lo clasifica, lo asocia a una postulación y, si corresponde,
 * mueve la tarjeta de columna (sin sacarla nunca de Rechazado/Descartado).
 */
@Service
public class EmailIngestService {

    public record Outcome(EmailEvent event, boolean imported, boolean statusChanged) {}

    private final EmailEventRepository emails;
    private final JobApplicationRepository applications;
    private final ApplicationService applicationService;
    private final EmailClassifier classifier;

    public EmailIngestService(EmailEventRepository emails, JobApplicationRepository applications,
                              ApplicationService applicationService, EmailClassifier classifier) {
        this.emails = emails;
        this.applications = applications;
        this.applicationService = applicationService;
        this.classifier = classifier;
    }

    @Transactional
    public Outcome ingest(EmailInput in, Long forcedApplicationId, ChangeOrigin origin) {
        if (in.gmailMessageId() != null && emails.existsByGmailMessageId(in.gmailMessageId())) {
            return new Outcome(null, false, false);
        }
        EmailClassifier.Result r = classifier.classify(in.sender(), in.subject(), in.snippet());
        EmailEvent e = new EmailEvent();
        e.setGmailMessageId(in.gmailMessageId());
        e.setThreadId(in.threadId());
        e.setSender(cut(in.sender(), 250));
        e.setSubject(cut(in.subject(), 250));
        e.setSnippet(cut(in.snippet(), 1000));
        e.setReceivedAt(in.receivedAt() == null ? Instant.now() : in.receivedAt());
        e.setKind(r.kind());
        e.setActionRequired(r.actionRequired());

        Optional<JobApplication> app = forcedApplicationId != null
            ? applications.findById(forcedApplicationId)
            : match(in);
        app.ifPresent(e::setApplication);
        emails.save(e);

        boolean changed = app.map(a -> apply(a, e, origin)).orElse(false);
        return new Outcome(e, true, changed);
    }

    /** Busca la postulación cuyo "emailMatchers" aparece en el remitente, asunto o resumen. */
    Optional<JobApplication> match(EmailInput in) {
        String text = EmailClassifier.normalize(String.join(" ",
            nz(in.sender()), nz(in.subject()), nz(in.snippet())));
        List<JobApplication> candidates = applications.findByEmailMatchersIsNotNull().stream()
            .filter(a -> Arrays.stream(a.getEmailMatchers().split(","))
                .map(String::trim).filter(t -> t.length() >= 3)
                .map(EmailClassifier::normalize)
                .anyMatch(text::contains))
            .toList();
        if (candidates.size() <= 1) {
            return candidates.stream().findFirst();
        }
        // Varias del mismo empleador: gana la que tenga palabras del cargo en el correo.
        return candidates.stream().max(Comparator
            .comparingInt((JobApplication a) -> roleHits(a.getRole(), text))
            .thenComparing(JobApplication::getUpdatedAt));
    }

    private static int roleHits(String role, String text) {
        return (int) Arrays.stream(EmailClassifier.normalize(nz(role)).split("[^a-z0-9]+"))
            .filter(w -> w.length() >= 4).filter(text::contains).count();
    }

    private boolean apply(JobApplication a, EmailEvent e, ChangeOrigin origin) {
        if (a.getStatus().isFinal()) {
            return false;
        }
        String note = "Correo: " + e.getSubject();
        return switch (e.getKind()) {
            case RECHAZO -> {
                a.setNextAction(null);
                yield applicationService.moveTo(a, ApplicationStatus.RECHAZADO, origin, note);
            }
            case ENTREVISTA, PRUEBA -> {
                a.setNextAction((e.getKind() == EmailKind.PRUEBA ? "Presentar prueba: " : "Preparar entrevista: ")
                    + e.getSubject());
                yield applicationService.moveTo(a, ApplicationStatus.EN_PROGRESO, origin, note);
            }
            case AVANCE -> applicationService.moveTo(a, ApplicationStatus.EN_PROGRESO, origin, note);
            case ACCION_REQUERIDA -> {
                a.setNextAction("Responder correo: " + e.getSubject());
                yield applicationService.moveTo(a, ApplicationStatus.ACCION_PENDIENTE, origin, note);
            }
            case RECIBIDA -> a.getStatus() == ApplicationStatus.POR_POSTULAR
                && applicationService.moveTo(a, ApplicationStatus.POSTULADO, origin, note);
            case OTRO -> false;
        };
    }

    private static String cut(String s, int max) {
        return s == null || s.length() <= max ? s : s.substring(0, max);
    }

    private static String nz(String s) {
        return s == null ? "" : s;
    }
}

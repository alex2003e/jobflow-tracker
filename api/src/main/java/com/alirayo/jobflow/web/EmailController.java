package com.alirayo.jobflow.web;

import com.alirayo.jobflow.domain.ChangeOrigin;
import com.alirayo.jobflow.gmail.EmailIngestService;
import com.alirayo.jobflow.gmail.GmailSyncService;
import com.alirayo.jobflow.repo.EmailEventRepository;
import com.alirayo.jobflow.web.Dtos.*;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class EmailController {

    private final EmailEventRepository emails;
    private final EmailIngestService ingest;
    private final GmailSyncService sync;

    public EmailController(EmailEventRepository emails, EmailIngestService ingest, GmailSyncService sync) {
        this.emails = emails;
        this.ingest = ingest;
        this.sync = sync;
    }

    /** Correos que no se pudieron asociar a ninguna postulación. */
    @GetMapping("/emails/unmatched")
    public List<EmailView> unmatched() {
        return emails.findByApplicationIsNullOrderByReceivedAtDesc().stream().map(EmailView::of).toList();
    }

    /** Ingresa un correo sin postulación fija: se clasifica y se asocia por emailMatchers. */
    @PostMapping("/emails")
    public EmailView ingest(@Valid @RequestBody EmailInput in,
                            @RequestHeader(value = "X-Origin", required = false) ChangeOrigin origin) {
        var out = ingest.ingest(in, null, origin == null ? ChangeOrigin.MANUAL : origin);
        return out.event() == null ? null : EmailView.of(out.event());
    }

    @PostMapping("/sync/gmail")
    public SyncResult syncGmail() {
        return sync.sync();
    }
}

package com.alirayo.jobflow.gmail;

import com.alirayo.jobflow.config.JobflowProperties;
import com.alirayo.jobflow.domain.ChangeOrigin;
import com.alirayo.jobflow.web.Dtos.EmailInput;
import com.alirayo.jobflow.web.Dtos.SyncResult;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class GmailSyncService {

    private static final Logger log = LoggerFactory.getLogger(GmailSyncService.class);

    static final String DEFAULT_QUERY = "newer_than:14d -in:sent -category:social "
        + "(postulación OR postulacion OR candidatura OR application OR applying OR \"proceso de selección\" "
        + "OR entrevista OR interview OR prueba OR test OR assessment OR \"gracias por\" OR \"thank you for\")";

    private final GmailClient gmail;
    private final EmailIngestService ingest;
    private final JobflowProperties props;

    public GmailSyncService(GmailClient gmail, EmailIngestService ingest, JobflowProperties props) {
        this.gmail = gmail;
        this.ingest = ingest;
        this.props = props;
    }

    public SyncResult sync() {
        if (!gmail.configured()) {
            return new SyncResult(0, 0, 0, 0, List.of("Gmail no está configurado: faltan GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET o GMAIL_REFRESH_TOKEN"));
        }
        JobflowProperties.Gmail g = props.gmail();
        String query = g.query() == null || g.query().isBlank() ? DEFAULT_QUERY : g.query();
        int max = g.maxMessages() == null ? 60 : g.maxMessages();

        List<GmailClient.Message> messages = gmail.search(query, max);
        int imported = 0, matched = 0, changes = 0;
        List<String> notes = new ArrayList<>();
        for (GmailClient.Message m : messages) {
            var out = ingest.ingest(new EmailInput(m.id(), m.threadId(), m.from(), m.subject(), m.snippet(), m.receivedAt()),
                null, ChangeOrigin.GMAIL);
            if (!out.imported()) continue;
            imported++;
            if (out.event().getApplication() != null) {
                matched++;
                if (out.statusChanged()) {
                    changes++;
                    notes.add(out.event().getApplication().getCompany() + " → " + out.event().getApplication().getStatus()
                        + " (" + m.subject() + ")");
                }
            }
        }
        log.info("Gmail sync: {} revisados, {} nuevos, {} asociados, {} cambios de estado", messages.size(), imported, matched, changes);
        return new SyncResult(messages.size(), imported, matched, changes, notes);
    }
}

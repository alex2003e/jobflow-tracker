package com.alirayo.jobflow.domain;

import com.alirayo.jobflow.repo.EmailEventRepository;
import com.alirayo.jobflow.repo.JobApplicationRepository;
import com.alirayo.jobflow.repo.StatusChangeRepository;
import com.alirayo.jobflow.web.Dtos.*;
import com.alirayo.jobflow.web.NotFoundException;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ApplicationService {

    private final JobApplicationRepository applications;
    private final EmailEventRepository emails;
    private final StatusChangeRepository history;

    public ApplicationService(JobApplicationRepository applications, EmailEventRepository emails,
                              StatusChangeRepository history) {
        this.applications = applications;
        this.emails = emails;
        this.history = history;
    }

    @Transactional(readOnly = true)
    public List<ApplicationView> list(ApplicationStatus status) {
        List<JobApplication> all = status == null
            ? applications.findAllByOrderByMatchScoreDescUpdatedAtDesc()
            : applications.findByStatusOrderByMatchScoreDesc(status);
        return all.stream().map(ApplicationView::of).toList();
    }

    @Transactional(readOnly = true)
    public ApplicationDetail detail(Long id) {
        JobApplication a = find(id);
        return new ApplicationDetail(
            ApplicationView.of(a),
            emails.findByApplicationIdOrderByReceivedAtDesc(id).stream().map(EmailView::of).toList(),
            history.findByApplicationIdOrderByChangedAtDesc(id).stream().map(HistoryView::of).toList());
    }

    @Transactional
    public ApplicationView create(ApplicationInput in, ChangeOrigin origin) {
        JobApplication a = new JobApplication();
        a.setCompany(in.company());
        a.setRole(in.role());
        a.setSource(in.source());
        a.setOfferUrl(in.offerUrl());
        a.setLocation(in.location());
        a.setSalary(in.salary());
        a.setMatchScore(in.matchScore());
        a.setMatchNotes(in.matchNotes());
        a.setStatus(in.status() == null ? ApplicationStatus.POR_POSTULAR : in.status());
        a.setCvSent(in.cvSent());
        a.setAppliedAt(in.appliedAt());
        a.setNextAction(in.nextAction());
        a.setNotAppliedReason(in.notAppliedReason());
        a.setEmailMatchers(in.emailMatchers());
        applications.save(a);
        history.save(new StatusChange(a, null, a.getStatus(), origin, "Creada"));
        return ApplicationView.of(a);
    }

    @Transactional
    public ApplicationView patch(Long id, ApplicationPatch p) {
        JobApplication a = find(id);
        if (p.company() != null) a.setCompany(p.company());
        if (p.role() != null) a.setRole(p.role());
        if (p.source() != null) a.setSource(p.source());
        if (p.offerUrl() != null) a.setOfferUrl(p.offerUrl());
        if (p.location() != null) a.setLocation(p.location());
        if (p.salary() != null) a.setSalary(p.salary());
        if (p.matchScore() != null) a.setMatchScore(p.matchScore());
        if (p.matchNotes() != null) a.setMatchNotes(p.matchNotes());
        if (p.cvSent() != null) a.setCvSent(p.cvSent());
        if (p.appliedAt() != null) a.setAppliedAt(p.appliedAt());
        if (p.nextAction() != null) a.setNextAction(p.nextAction());
        if (p.notAppliedReason() != null) a.setNotAppliedReason(p.notAppliedReason());
        if (p.emailMatchers() != null) a.setEmailMatchers(p.emailMatchers());
        return ApplicationView.of(applications.save(a));
    }

    @Transactional
    public ApplicationView changeStatus(Long id, ApplicationStatus to, ChangeOrigin origin, String note) {
        JobApplication a = find(id);
        moveTo(a, to, origin, note);
        return ApplicationView.of(a);
    }

    /** Cambia el estado y deja rastro en el historial. No hace nada si ya está en ese estado. */
    @Transactional
    public boolean moveTo(JobApplication a, ApplicationStatus to, ChangeOrigin origin, String note) {
        if (a.getStatus() == to) {
            return false;
        }
        history.save(new StatusChange(a, a.getStatus(), to, origin, note));
        a.setStatus(to);
        applications.save(a);
        return true;
    }

    @Transactional
    public void delete(Long id) {
        applications.delete(find(id));
    }

    JobApplication find(Long id) {
        return applications.findById(id).orElseThrow(() -> new NotFoundException("Postulación " + id + " no existe"));
    }
}

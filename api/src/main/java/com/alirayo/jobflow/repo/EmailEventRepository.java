package com.alirayo.jobflow.repo;

import com.alirayo.jobflow.domain.EmailEvent;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EmailEventRepository extends JpaRepository<EmailEvent, Long> {
    boolean existsByGmailMessageId(String gmailMessageId);
    List<EmailEvent> findByApplicationIdOrderByReceivedAtDesc(Long applicationId);
    List<EmailEvent> findByApplicationIsNullOrderByReceivedAtDesc();
}

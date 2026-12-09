package com.alirayo.jobflow.repo;

import com.alirayo.jobflow.domain.StatusChange;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StatusChangeRepository extends JpaRepository<StatusChange, Long> {
    List<StatusChange> findByApplicationIdOrderByChangedAtDesc(Long applicationId);
}

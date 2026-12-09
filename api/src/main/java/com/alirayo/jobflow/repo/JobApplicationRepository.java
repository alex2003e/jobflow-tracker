package com.alirayo.jobflow.repo;

import com.alirayo.jobflow.domain.ApplicationStatus;
import com.alirayo.jobflow.domain.JobApplication;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {
    List<JobApplication> findAllByOrderByMatchScoreDescUpdatedAtDesc();
    List<JobApplication> findByStatusOrderByMatchScoreDesc(ApplicationStatus status);
    List<JobApplication> findByEmailMatchersIsNotNull();
}

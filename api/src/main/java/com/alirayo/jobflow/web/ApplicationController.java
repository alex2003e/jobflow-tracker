package com.alirayo.jobflow.web;

import com.alirayo.jobflow.domain.ApplicationService;
import com.alirayo.jobflow.domain.ApplicationStatus;
import com.alirayo.jobflow.domain.ChangeOrigin;
import com.alirayo.jobflow.gmail.EmailIngestService;
import com.alirayo.jobflow.web.Dtos.*;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/applications")
public class ApplicationController {

    private final ApplicationService service;
    private final EmailIngestService ingest;

    public ApplicationController(ApplicationService service, EmailIngestService ingest) {
        this.service = service;
        this.ingest = ingest;
    }

    @GetMapping
    public List<ApplicationView> list(@RequestParam(required = false) ApplicationStatus status) {
        return service.list(status);
    }

    @GetMapping("/{id}")
    public ApplicationDetail detail(@PathVariable Long id) {
        return service.detail(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApplicationView create(@Valid @RequestBody ApplicationInput in,
                                  @RequestHeader(value = "X-Origin", required = false) ChangeOrigin origin) {
        return service.create(in, origin == null ? ChangeOrigin.MANUAL : origin);
    }

    @PatchMapping("/{id}")
    public ApplicationView patch(@PathVariable Long id, @Valid @RequestBody ApplicationPatch patch) {
        return service.patch(id, patch);
    }

    @PostMapping("/{id}/status")
    public ApplicationView status(@PathVariable Long id, @Valid @RequestBody StatusInput in) {
        return service.changeStatus(id, in.status(), in.origin() == null ? ChangeOrigin.MANUAL : in.origin(), in.note());
    }

    /** Registra a mano un correo asociado a esta postulación (lo usa el MCP). */
    @PostMapping("/{id}/emails")
    @ResponseStatus(HttpStatus.CREATED)
    public ApplicationDetail addEmail(@PathVariable Long id, @Valid @RequestBody EmailInput in,
                                      @RequestHeader(value = "X-Origin", required = false) ChangeOrigin origin) {
        service.detail(id); // 404 si no existe
        ingest.ingest(in, id, origin == null ? ChangeOrigin.MANUAL : origin);
        return service.detail(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}

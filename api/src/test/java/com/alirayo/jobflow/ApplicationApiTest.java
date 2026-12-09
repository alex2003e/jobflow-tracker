package com.alirayo.jobflow;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class ApplicationApiTest {

    private static final String KEY = "test-key";

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    @Test
    void rejectsRequestsWithoutApiKey() throws Exception {
        mvc.perform(get("/api/applications")).andExpect(status().isUnauthorized());
    }

    @Test
    void healthIsPublic() throws Exception {
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
    }

    @Test
    void emailMovesCardAndKeepsHistory() throws Exception {
        long id = create("""
            {"company":"Acme","role":"Backend Developer Node","status":"POSTULADO","matchScore":82,
             "emailMatchers":"acme.com, acme"}""");

        // Un correo de prueba técnica la pasa a En progreso con siguiente acción.
        mvc.perform(post("/api/emails").header("X-API-Key", KEY).contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"gmailMessageId":"m1","sender":"talento@acme.com","subject":"Invitación a pruebas técnicas"}"""))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.kind").value("PRUEBA"))
            .andExpect(jsonPath("$.applicationId").value(id));

        mvc.perform(get("/api/applications/" + id).header("X-API-Key", KEY))
            .andExpect(jsonPath("$.application.status").value("EN_PROGRESO"))
            .andExpect(jsonPath("$.application.nextAction").value(org.hamcrest.Matchers.startsWith("Presentar prueba")))
            .andExpect(jsonPath("$.emails.length()").value(1))
            .andExpect(jsonPath("$.history[0].to").value("EN_PROGRESO"))
            .andExpect(jsonPath("$.history[0].origin").value("MANUAL"));

        // El mismo mensaje de Gmail no se importa dos veces.
        mvc.perform(post("/api/emails").header("X-API-Key", KEY).contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"gmailMessageId":"m1","sender":"talento@acme.com","subject":"Invitación a pruebas técnicas"}"""))
            .andExpect(status().isOk());

        // Un rechazo la cierra, y un correo posterior de "recibida" no la reabre.
        mvc.perform(post("/api/emails").header("X-API-Key", KEY).contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"gmailMessageId":"m2","sender":"talento@acme.com","subject":"Gracias por participar, no continúas"}"""));
        mvc.perform(post("/api/emails").header("X-API-Key", KEY).contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"gmailMessageId":"m3","sender":"talento@acme.com","subject":"Thank you for applying"}"""));

        mvc.perform(get("/api/applications/" + id).header("X-API-Key", KEY))
            .andExpect(jsonPath("$.application.status").value("RECHAZADO"))
            .andExpect(jsonPath("$.emails.length()").value(3));
    }

    @Test
    void manualStatusChangeAndPatch() throws Exception {
        long id = create("""
            {"company":"Beta","role":"Full Stack","matchScore":70}""");
        mvc.perform(post("/api/applications/" + id + "/status").header("X-API-Key", KEY)
                .contentType(MediaType.APPLICATION_JSON).content("""
                    {"status":"ACCION_PENDIENTE","note":"Falta cédula"}"""))
            .andExpect(jsonPath("$.status").value("ACCION_PENDIENTE"));
        mvc.perform(patch("/api/applications/" + id).header("X-API-Key", KEY)
                .contentType(MediaType.APPLICATION_JSON).content("""
                    {"notAppliedReason":"El portal pide la cédula","cvSent":"CV_Backend.pdf"}"""))
            .andExpect(jsonPath("$.notAppliedReason").value("El portal pide la cédula"))
            .andExpect(jsonPath("$.cvSent").value("CV_Backend.pdf"))
            .andExpect(jsonPath("$.company").value("Beta"));
        mvc.perform(get("/api/applications/999999").header("X-API-Key", KEY)).andExpect(status().isNotFound());
    }

    @Test
    void syncWithoutCredentialsExplainsWhatIsMissing() throws Exception {
        mvc.perform(post("/api/sync/gmail").header("X-API-Key", KEY))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.notes[0]").value(org.hamcrest.Matchers.containsString("Gmail no está configurado")));
    }

    private long create(String body) throws Exception {
        String res = mvc.perform(post("/api/applications").header("X-API-Key", KEY)
                .contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        JsonNode n = json.readTree(res);
        return n.get("id").asLong();
    }
}

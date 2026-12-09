package com.alirayo.jobflow.gmail;

import com.alirayo.jobflow.config.JobflowProperties;
import com.fasterxml.jackson.databind.JsonNode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Cliente mínimo de la Gmail API por REST (sin SDK): renueva el access token con el refresh token
 * y lee solo metadatos (remitente, asunto, fecha y resumen). Scope necesario: gmail.readonly.
 */
@Component
public class GmailClient {

    public record Message(String id, String threadId, String from, String subject, String snippet, Instant receivedAt) {}

    private static final String TOKEN_URL = "https://oauth2.googleapis.com/token";
    private static final String API = "https://gmail.googleapis.com/gmail/v1/users/me";

    private final RestClient http = RestClient.create();
    private final JobflowProperties props;

    public GmailClient(JobflowProperties props) {
        this.props = props;
    }

    public boolean configured() {
        return props.gmail() != null && props.gmail().configured();
    }

    public List<Message> search(String query, int max) {
        String token = accessToken();
        java.net.URI url = UriComponentsBuilder.fromHttpUrl(API + "/messages")
            .queryParam("q", query).queryParam("maxResults", max).build().encode().toUri();
        JsonNode list = http.get().uri(url).header("Authorization", "Bearer " + token)
            .retrieve().body(JsonNode.class);
        List<Message> out = new ArrayList<>();
        if (list == null || !list.has("messages")) {
            return out;
        }
        for (JsonNode m : list.get("messages")) {
            out.add(get(m.get("id").asText(), token));
        }
        return out;
    }

    private Message get(String id, String token) {
        java.net.URI url = java.net.URI.create(API + "/messages/" + id + "?format=metadata&metadataHeaders=From&metadataHeaders=Subject");
        JsonNode n = http.get().uri(url).header("Authorization", "Bearer " + token).retrieve().body(JsonNode.class);
        String from = "", subject = "";
        for (JsonNode h : n.path("payload").path("headers")) {
            String name = h.path("name").asText();
            if ("From".equalsIgnoreCase(name)) from = h.path("value").asText();
            if ("Subject".equalsIgnoreCase(name)) subject = h.path("value").asText();
        }
        Instant at = Instant.ofEpochMilli(n.path("internalDate").asLong(System.currentTimeMillis()));
        return new Message(id, n.path("threadId").asText(), from, subject, n.path("snippet").asText(), at);
    }

    private String accessToken() {
        JobflowProperties.Gmail g = props.gmail();
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("client_id", g.clientId());
        form.add("client_secret", g.clientSecret());
        form.add("refresh_token", g.refreshToken());
        form.add("grant_type", "refresh_token");
        JsonNode res = http.post().uri(TOKEN_URL).contentType(MediaType.APPLICATION_FORM_URLENCODED)
            .body(form).retrieve().body(JsonNode.class);
        if (res == null || !res.has("access_token")) {
            throw new IllegalStateException("Google no devolvió access_token; revisa las credenciales de Gmail");
        }
        return res.get("access_token").asText();
    }
}

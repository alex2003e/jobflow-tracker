package com.alirayo.jobflow.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configuración desde variables de entorno (ver application.yml).
 *
 * @param apiKey     clave que deben enviar el frontend y el MCP en el header X-API-Key
 * @param gmail      credenciales OAuth de Gmail (solo lectura) y búsqueda a sincronizar
 */
@ConfigurationProperties(prefix = "jobflow")
public record JobflowProperties(String apiKey, Gmail gmail) {

    public record Gmail(String clientId, String clientSecret, String refreshToken, String query, Integer maxMessages) {
        public boolean configured() {
            return notBlank(clientId) && notBlank(clientSecret) && notBlank(refreshToken);
        }

        private static boolean notBlank(String s) {
            return s != null && !s.isBlank();
        }
    }
}

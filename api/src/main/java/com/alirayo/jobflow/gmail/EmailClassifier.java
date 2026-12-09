package com.alirayo.jobflow.gmail;

import com.alirayo.jobflow.domain.EmailKind;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/**
 * Clasifica correos de procesos de selección (español e inglés) con reglas simples.
 * El orden importa: un rechazo pesa más que un "gracias por postular".
 */
@Component
public class EmailClassifier {

    public record Result(EmailKind kind, boolean actionRequired) {}

    private record Rule(EmailKind kind, boolean action, Pattern pattern) {}

    private static Pattern p(String regex) {
        return Pattern.compile(regex, Pattern.CASE_INSENSITIVE);
    }

    private static final List<Rule> RULES = List.of(
        new Rule(EmailKind.RECHAZO, false, p(
            "no continuas|no continuar|no seguiras|avanzar sin tu|sin tu postulacion|otros candidatos|other candidates"
            + "|lamentamos|unfortunately|not moving forward|not to move forward|decided to move forward with"
            + "|gracias por participar|gracias por ser parte de este proceso|proceso finalizado|no fuiste seleccionad"
            + "|no has sido seleccionad|descartad|position has been filled")),
        new Rule(EmailKind.ENTREVISTA, true, p(
            "entrevista|interview|agendar (una )?(llamada|reunion)|schedule (a|your) (call|meeting)|calendly")),
        new Rule(EmailKind.PRUEBA, true, p(
            "prueba tecnica|pruebas tecnicas|responde(r)? (a )?el test|realizar test|assessment|technical test|coding challenge"
            + "|reto tecnico|hackerrank|codility|evaluacion")),
        new Rule(EmailKind.ACCION_REQUERIDA, true, p(
            "confirma tu correo|completa tu postulacion|completar tu postulacion|complete your application|verify your|verifica tu"
            + "|account verification|informacion complementaria|podrias responder|necesitamos que|documentos requeridos")),
        new Rule(EmailKind.AVANCE, false, p(
            "tu candidatura avanza|avanzas|siguiente etapa|next step|tu perfil hace match|preseleccionad|shortlisted|hdv vista")),
        new Rule(EmailKind.RECIBIDA, false, p(
            "recibimos tu postulacion|hemos recibido|received your application|thank you for applying|thanks for applying"
            + "|gracias por postular|gracias por tu interes|postulacion recibida|application received|se envio tu postulacion"))
    );

    public Result classify(String sender, String subject, String snippet) {
        String text = normalize(String.join(" ", nz(sender), nz(subject), nz(snippet)));
        for (Rule rule : RULES) {
            if (rule.pattern().matcher(text).find()) {
                return new Result(rule.kind(), rule.action());
            }
        }
        return new Result(EmailKind.OTRO, false);
    }

    /** Minúsculas y sin tildes, para que "postulación" y "postulacion" coincidan. */
    static String normalize(String s) {
        String noAccents = Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return noAccents.toLowerCase(Locale.ROOT);
    }

    private static String nz(String s) {
        return s == null ? "" : s;
    }
}

package com.alirayo.jobflow;

import static org.assertj.core.api.Assertions.assertThat;

import com.alirayo.jobflow.domain.EmailKind;
import com.alirayo.jobflow.gmail.EmailClassifier;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class EmailClassifierTest {

    private final EmailClassifier classifier = new EmailClassifier();

    @ParameterizedTest(name = "{0} → {1}")
    @CsvSource(delimiter = '|', textBlock = """
        ¡Gracias por participar! no continúas en el proceso            | RECHAZO
        Update on your application: unfortunately we will not move     | RECHAZO
        Queremos informarte que decidimos avanzar sin tu postulación    | RECHAZO
        Invitación a pruebas técnicas                                   | PRUEBA
        Responder a el test para avanzar en el proceso                 | PRUEBA
        Agendemos tu entrevista con el equipo                          | ENTREVISTA
        Confirma tu correo para completar tu postulación               | ACCION_REQUERIDA
        Información complementaria                                     | ACCION_REQUERIDA
        Ali, tu candidatura avanza en el proceso de selección           | AVANCE
        Thank you for applying to Finaktiva SAS                        | RECIBIDA
        ¡Ya recibimos tu postulación pa' trabajar con nosotr@s!         | RECIBIDA
        Tienes alertas pendientes en Finanzas                          | OTRO
        """)
    void classifiesSubjects(String subject, EmailKind expected) {
        assertThat(classifier.classify("rrhh@empresa.com", subject, "").kind()).isEqualTo(expected);
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
        Invitación a pruebas técnicas         | true
        Thank you for applying                | false
        Gracias por participar, no continúas  | false
        """)
    void flagsActionRequired(String subject, boolean action) {
        assertThat(classifier.classify("", subject, "").actionRequired()).isEqualTo(action);
    }
}

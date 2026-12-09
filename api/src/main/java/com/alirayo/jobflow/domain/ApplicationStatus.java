package com.alirayo.jobflow.domain;

/** Columnas del tablero, en el orden en que avanza una postulación. */
public enum ApplicationStatus {
    POR_POSTULAR,
    ACCION_PENDIENTE,
    POSTULADO,
    EN_PROGRESO,
    RECHAZADO,
    DESCARTADO;

    /** Estados finales: un correo automático nunca saca una postulación de aquí. */
    public boolean isFinal() {
        return this == RECHAZADO || this == DESCARTADO;
    }
}

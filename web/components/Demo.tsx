"use client";

import { useEffect, useState } from "react";
import styles from "./demo.module.css";

/** Demo con datos inventados: llega un correo, el clasificador lo etiqueta y la tarjeta cambia de columna. */

type Col = "POSTULADO" | "EN_PROGRESO" | "ACCION_PENDIENTE" | "RECHAZADO";
type Card = { id: string; company: string; role: string; match: number; col: Col };
type Step = { card: string; from: string; subject: string; kind: string; to: Col; log: string };

const COLS: { id: Col; label: string }[] = [
  { id: "POSTULADO", label: "Postulado" },
  { id: "EN_PROGRESO", label: "En progreso" },
  { id: "ACCION_PENDIENTE", label: "Te toca a ti" },
  { id: "RECHAZADO", label: "Rechazado" },
];

const START: Card[] = [
  { id: "acme", company: "Acme Pagos", role: "Backend Node.js", match: 86, col: "POSTULADO" },
  { id: "nodo", company: "Nodo Logística", role: "Python Developer", match: 78, col: "POSTULADO" },
  { id: "cafeto", company: "Cafeto Labs", role: "Full Stack", match: 64, col: "POSTULADO" },
  { id: "ruta", company: "Ruta Verde", role: "NestJS Developer", match: 81, col: "POSTULADO" },
];

const STEPS: Step[] = [
  { card: "acme", from: "talento@acmepagos.co", subject: "Invitación a prueba técnica", kind: "PRUEBA", to: "EN_PROGRESO",
    log: "Acme Pagos → En progreso · próxima acción: presentar prueba" },
  { card: "ruta", from: "no-reply@portal-empleo.co", subject: "Confirma tu correo para completar tu postulación", kind: "ACCIÓN REQUERIDA", to: "ACCION_PENDIENTE",
    log: "Ruta Verde → Te toca a ti · confirmar correo" },
  { card: "cafeto", from: "rrhh@cafetolabs.io", subject: "Gracias por participar, no continúas en el proceso", kind: "RECHAZO", to: "RECHAZADO",
    log: "Cafeto Labs → Rechazado" },
  { card: "nodo", from: "seleccion@nodo.com.co", subject: "Agendemos tu entrevista técnica", kind: "ENTREVISTA", to: "EN_PROGRESO",
    log: "Nodo Logística → En progreso · preparar entrevista" },
];

const TICK = 2600;

export default function Demo() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setTick((k) => k + 1), TICK);
    return () => clearInterval(t);
  }, []);

  // Todo se deriva del contador: cada correo ocupa dos tiempos (llega → se mueve la tarjeta) y al final hay una pausa.
  const cycle = STEPS.length * 2 + 2;
  const k = tick % cycle;
  const step = Math.min(Math.floor(k / 2), STEPS.length - 1);
  const done = k >= STEPS.length * 2;
  const phase: "mail" | "move" = done ? "move" : k % 2 === 0 ? "mail" : "move";
  const applied = done ? STEPS.length : phase === "move" ? step + 1 : step;
  const cards = START.map((c) => {
    const last = STEPS.slice(0, applied).filter((st) => st.card === c.id).pop();
    return last ? { ...c, col: last.to } : c;
  });
  const log = STEPS.slice(0, applied).map((st) => st.log).reverse().slice(0, 3);
  const current = done ? undefined : STEPS[step];
  const inbox = STEPS.slice(0, step + 1).reverse().slice(0, 3);

  return (
    <div className={styles.demo} aria-label="Demostración animada con datos de ejemplo">
      <div className={styles.inbox}>
        <div className={styles.inboxHead}>
          <span>Bandeja de entrada</span>
          <span className={styles.sync}>Gmail API · sincronizando</span>
        </div>
        <ul>
          {inbox.map((m, i) => (
            <li key={m.subject} className={i === 0 ? styles.newMail : undefined}>
              <span className={styles.from}>{m.from}</span>
              <span className={styles.subject}>{m.subject}</span>
              <span className={`${styles.kind} ${i === 0 && phase === "mail" ? styles.kindPending : ""}`}>
                {i === 0 && phase === "mail" ? "clasificando…" : m.kind}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.board}>
        {COLS.map((col) => (
          <div key={col.id} className={styles.col} data-col={col.id}>
            <div className={styles.colHead}>
              {col.label} <b>{cards.filter((c) => c.col === col.id).length}</b>
            </div>
            {cards
              .filter((c) => c.col === col.id)
              .map((c) => {
                const moved = current && phase === "move" && current.card === c.id;
                const hot = current && phase === "mail" && current.card === c.id;
                return (
                  <div key={c.id} className={`${styles.card} ${moved ? styles.arrived : ""} ${hot ? styles.hot : ""}`}>
                    <div className={styles.cardTop}>
                      <span className={styles.company}>{c.company}</span>
                      <span className={styles.match}>{c.match}%</span>
                    </div>
                    <span className={styles.role}>{c.role}</span>
                  </div>
                );
              })}
          </div>
        ))}
      </div>

      <div className={styles.log} aria-live="off">
        {log.length === 0 ? <span className="muted">Esperando correos…</span> : log.map((l) => <span key={l}>{l}</span>)}
      </div>
      <p className={styles.sample}>Datos de ejemplo. El tablero real está protegido.</p>
    </div>
  );
}

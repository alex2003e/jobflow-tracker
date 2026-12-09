"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./board.module.css";
import {
  KIND_LABEL,
  STATUSES,
  STATUS_HINT,
  STATUS_LABEL,
  type Application,
  type ApplicationDetail,
  type Status,
  type SyncResult,
} from "@/lib/types";

const ORIGIN_LABEL = { SEED: "Carga inicial", MANUAL: "Manual", GMAIL: "Gmail", MCP: "Claude" } as const;
const GMAIL_USER = process.env.NEXT_PUBLIC_GMAIL_USER ?? "";

function gmailLink(threadId: string | null) {
  if (!threadId || !/^[0-9a-f]+$/i.test(threadId)) return null;
  const decimal = BigInt("0x" + threadId).toString();
  const auth = GMAIL_USER ? `?authuser=${encodeURIComponent(GMAIL_USER)}` : "";
  return `https://mail.google.com/mail/${auth}#all/thread-f:${decimal}`;
}

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(iso + "T12:00:00") : new Date(iso);
  return isNaN(+d) ? iso : d.toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" });
}

async function json<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error ?? res.statusText);
  return body as T;
}

export default function Board({ initial, loadError }: { initial: Application[]; loadError: string | null }) {
  const [apps, setApps] = useState(initial);
  const [query, setQuery] = useState("");
  const [minMatch, setMinMatch] = useState(0);
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<Status | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(loadError);
  const [syncing, setSyncing] = useState(false);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps.filter(
      (a) =>
        (a.matchScore ?? 0) >= minMatch &&
        (!q || `${a.company} ${a.role} ${a.source ?? ""}`.toLowerCase().includes(q)),
    );
  }, [apps, query, minMatch]);

  async function move(id: number, to: Status) {
    const prev = apps;
    const card = apps.find((a) => a.id === id);
    if (!card || card.status === to) return;
    setApps((list) => list.map((a) => (a.id === id ? { ...a, status: to } : a)));
    try {
      const updated = await json<Application>(
        await fetch(`/api/board/applications/${id}/status`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: to }),
        }),
      );
      setApps((list) => list.map((a) => (a.id === id ? updated : a)));
    } catch (e) {
      setApps(prev);
      setNotice(`No se movió ${card.company}: ${(e as Error).message}`);
    }
  }

  async function sync() {
    setSyncing(true);
    setNotice(null);
    try {
      const r = await json<SyncResult>(await fetch("/api/board/sync", { method: "POST" }));
      const parts = [`${r.scanned} correos revisados`, `${r.imported} nuevos`, `${r.statusChanges} tarjetas movidas`];
      setNotice([parts.join(", ") + ".", ...r.notes].join(" "));
      setApps(await json<Application[]>(await fetch("/api/board/applications")));
    } catch (e) {
      setNotice(`La sincronización falló: ${(e as Error).message}`);
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className={styles.shell}>
      <header className={styles.top}>
        <a href="/" className={styles.brand}>JobFlow</a>
        <div className={styles.filters}>
          <input
            type="search"
            placeholder="Buscar empresa, cargo o portal"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Buscar postulaciones"
          />
          <label className={styles.range}>
            Match mínimo <b>{minMatch}%</b>
            <input type="range" min={0} max={100} step={5} value={minMatch} onChange={(e) => setMinMatch(+e.target.value)} />
          </label>
        </div>
        <div className={styles.actions}>
          <button className="btn primary" onClick={sync} disabled={syncing}>
            {syncing ? "Sincronizando…" : "Sincronizar Gmail"}
          </button>
          <form action="/api/auth/logout" method="post">
            <button className="btn" type="submit">Salir</button>
          </form>
        </div>
      </header>

      {notice && (
        <div className={styles.notice} role="status">
          <span>{notice}</span>
          <button onClick={() => setNotice(null)} aria-label="Cerrar aviso">×</button>
        </div>
      )}

      <main className={styles.board}>
        {STATUSES.map((s) => {
          const cards = visible.filter((a) => a.status === s);
          return (
            <section
              key={s}
              className={`${styles.col} ${over === s ? styles.over : ""}`}
              data-s={s}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(s);
              }}
              onDragLeave={() => setOver((o) => (o === s ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                if (dragging != null) move(dragging, s);
                setDragging(null);
              }}
            >
              <header>
                <h2>{STATUS_LABEL[s]} <span>{cards.length}</span></h2>
                <p>{STATUS_HINT[s]}</p>
              </header>
              <div className={styles.cards}>
                {cards.length === 0 && <p className={styles.empty}>Arrastra aquí una tarjeta</p>}
                {cards.map((a) => (
                  <button
                    key={a.id}
                    className={styles.card}
                    draggable
                    onDragStart={() => setDragging(a.id)}
                    onDragEnd={() => setDragging(null)}
                    onClick={() => setOpenId(a.id)}
                  >
                    <span className={styles.cardTop}>
                      <strong>{a.company}</strong>
                      {a.matchScore != null && <span className={styles.match}>{a.matchScore}%</span>}
                    </span>
                    <span className={styles.role}>{a.role}</span>
                    {(a.nextAction || a.notAppliedReason) && (
                      <span className={styles.next}>{a.nextAction ?? a.notAppliedReason}</span>
                    )}
                    {a.source && <span className={styles.source}>{a.source}</span>}
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </main>

      {openId != null && (
        <Drawer
          id={openId}
          onClose={() => setOpenId(null)}
          onMove={(to) => move(openId, to)}
          onSaved={(a) => setApps((list) => list.map((x) => (x.id === a.id ? a : x)))}
        />
      )}
    </div>
  );
}

function Drawer({
  id,
  onClose,
  onMove,
  onSaved,
}: {
  id: number;
  onClose: () => void;
  onMove: (to: Status) => Promise<void>;
  onSaved: (a: Application) => void;
}) {
  const [detail, setDetail] = useState<ApplicationDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [next, setNext] = useState("");

  const load = () =>
    fetch(`/api/board/applications/${id}`)
      .then((r) => json<ApplicationDetail>(r))
      .then((d) => {
        setDetail(d);
        setNext(d.application.nextAction ?? "");
      })
      .catch((e: Error) => setError(e.message));

  useEffect(() => {
    load();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function saveNext() {
    try {
      const a = await json<Application>(
        await fetch(`/api/board/applications/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nextAction: next }),
        }),
      );
      onSaved(a);
      setDetail((d) => (d ? { ...d, application: a } : d));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const a = detail?.application;
  return (
    <div className={styles.scrim} onClick={onClose}>
      <aside className={styles.drawer} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Detalle de la postulación">
        <button className={styles.close} onClick={onClose} aria-label="Cerrar detalle">×</button>
        {error && <p className={styles.error}>{error}</p>}
        {!a && !error && <p className="muted">Cargando…</p>}
        {a && detail && (
          <>
            <header className={styles.dHead}>
              <h2>{a.company}</h2>
              <p>{a.role}</p>
              <select
                value={a.status}
                data-s={a.status}
                className={styles.statusSelect}
                aria-label="Estado"
                onChange={async (e) => {
                  await onMove(e.target.value as Status);
                  load();
                }}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                ))}
              </select>
            </header>

            <dl className={styles.facts}>
              <div><dt>Oferta</dt><dd>{a.offerUrl ? <a href={a.offerUrl} target="_blank" rel="noreferrer">Abrir oferta en {a.source ?? "el portal"}</a> : "Sin enlace"}</dd></div>
              <div><dt>CV enviado</dt><dd>{a.cvSent ?? "Ninguno todavía"}</dd></div>
              <div><dt>Postulada el</dt><dd>{fmtDate(a.appliedAt)}</dd></div>
              <div><dt>Ubicación</dt><dd>{a.location ?? "—"}</dd></div>
              <div><dt>Salario</dt><dd>{a.salary ?? "No publicado"}</dd></div>
              <div><dt>Match</dt><dd>{a.matchScore != null ? `${a.matchScore}%` : "—"}{a.matchNotes && <span className={styles.sub}>{a.matchNotes}</span>}</dd></div>
              {a.notAppliedReason && <div><dt>Por qué no se postuló</dt><dd>{a.notAppliedReason}</dd></div>}
            </dl>

            <section className={styles.block}>
              <h3>Próxima acción</h3>
              <div className={styles.nextEdit}>
                <input value={next} onChange={(e) => setNext(e.target.value)} placeholder="Ej.: responder al reclutador" aria-label="Próxima acción" />
                <button className="btn" onClick={saveNext} disabled={next === (a.nextAction ?? "")}>Guardar</button>
              </div>
            </section>

            <section className={styles.block}>
              <h3>Correos ({detail.emails.length})</h3>
              {detail.emails.length === 0 && <p className="muted">Todavía no hay correos asociados.</p>}
              <ul className={styles.emails}>
                {detail.emails.map((m) => {
                  const link = gmailLink(m.threadId);
                  return (
                    <li key={m.id}>
                      <span className={styles.kind} data-k={m.kind}>{KIND_LABEL[m.kind]}</span>
                      <div>
                        <strong>{link ? <a href={link} target="_blank" rel="noreferrer">{m.subject}</a> : m.subject}</strong>
                        <span className={styles.sub}>{m.sender} · {fmtDate(m.receivedAt)}</span>
                        {m.snippet && <span className={styles.snippet}>{m.snippet}</span>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className={styles.block}>
              <h3>Historial</h3>
              <ol className={styles.history}>
                {detail.history.map((h, i) => (
                  <li key={i}>
                    <span className={styles.sub}>{fmtDate(h.at)} · {ORIGIN_LABEL[h.origin]}</span>
                    <span>{h.from ? `${STATUS_LABEL[h.from]} → ${STATUS_LABEL[h.to]}` : STATUS_LABEL[h.to]}</span>
                    {h.note && <span className={styles.sub}>{h.note}</span>}
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}
      </aside>
    </div>
  );
}

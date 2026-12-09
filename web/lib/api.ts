import "server-only";
import type { Application, ApplicationDetail, EmailEvent, Status, SyncResult } from "./types";

/** Cliente del lado del servidor para la API Spring Boot. La API key nunca llega al navegador. */
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call<T>(path: string, init: RequestInit & { origin?: string } = {}): Promise<T> {
  const base = process.env.API_URL;
  const key = process.env.API_KEY;
  if (!base || !key) throw new ApiError(500, "Falta configurar API_URL o API_KEY");
  const res = await fetch(base.replace(/\/$/, "") + path, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": key,
      ...(init.origin ? { "X-Origin": init.origin } : {}),
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) {
    let msg = res.statusText;
    try {
      msg = (await res.json()).error ?? msg;
    } catch {}
    throw new ApiError(res.status, msg);
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export const api = {
  list: (status?: Status) => call<Application[]>(`/api/applications${status ? `?status=${status}` : ""}`),
  detail: (id: number) => call<ApplicationDetail>(`/api/applications/${id}`),
  create: (body: Partial<Application>, origin = "MANUAL") =>
    call<Application>("/api/applications", { method: "POST", body: JSON.stringify(body), origin }),
  patch: (id: number, body: Partial<Application>) =>
    call<Application>(`/api/applications/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  setStatus: (id: number, status: Status, note?: string, origin = "MANUAL") =>
    call<Application>(`/api/applications/${id}/status`, {
      method: "POST",
      body: JSON.stringify({ status, note, origin }),
    }),
  addEmail: (id: number, email: Partial<EmailEvent>, origin = "MANUAL") =>
    call<ApplicationDetail>(`/api/applications/${id}/emails`, { method: "POST", body: JSON.stringify(email), origin }),
  ingestEmail: (email: Partial<EmailEvent>, origin = "MANUAL") =>
    call<EmailEvent | null>("/api/emails", { method: "POST", body: JSON.stringify(email), origin }),
  unmatched: () => call<EmailEvent[]>("/api/emails/unmatched"),
  syncGmail: () => call<SyncResult>("/api/sync/gmail", { method: "POST" }),
};

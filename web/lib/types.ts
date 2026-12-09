export const STATUSES = [
  "POR_POSTULAR",
  "ACCION_PENDIENTE",
  "POSTULADO",
  "EN_PROGRESO",
  "RECHAZADO",
  "DESCARTADO",
] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  POR_POSTULAR: "Por postular",
  ACCION_PENDIENTE: "Te toca a ti",
  POSTULADO: "Postulado",
  EN_PROGRESO: "En progreso",
  RECHAZADO: "Rechazado",
  DESCARTADO: "Descartado",
};

export const STATUS_HINT: Record<Status, string> = {
  POR_POSTULAR: "Ofertas nuevas, ordenadas por match",
  ACCION_PENDIENTE: "Falta algo tuyo para avanzar",
  POSTULADO: "Enviada, esperando respuesta",
  EN_PROGRESO: "Pruebas, entrevistas o avance",
  RECHAZADO: "La empresa cerró tu proceso",
  DESCARTADO: "No se postuló o ya no aplica",
};

export type EmailKind = "RECIBIDA" | "AVANCE" | "PRUEBA" | "ENTREVISTA" | "ACCION_REQUERIDA" | "RECHAZO" | "OTRO";

export const KIND_LABEL: Record<EmailKind, string> = {
  RECIBIDA: "Recibida",
  AVANCE: "Avance",
  PRUEBA: "Prueba",
  ENTREVISTA: "Entrevista",
  ACCION_REQUERIDA: "Acción requerida",
  RECHAZO: "Rechazo",
  OTRO: "Otro",
};

export type Application = {
  id: number;
  company: string;
  role: string;
  source: string | null;
  offerUrl: string | null;
  location: string | null;
  salary: string | null;
  matchScore: number | null;
  matchNotes: string | null;
  status: Status;
  cvSent: string | null;
  appliedAt: string | null;
  nextAction: string | null;
  notAppliedReason: string | null;
  emailMatchers: string | null;
  updatedAt: string;
};

export type EmailEvent = {
  id: number;
  applicationId: number | null;
  gmailMessageId: string | null;
  threadId: string | null;
  sender: string | null;
  subject: string;
  snippet: string | null;
  receivedAt: string | null;
  kind: EmailKind;
  actionRequired: boolean;
};

export type HistoryEntry = {
  from: Status | null;
  to: Status;
  at: string;
  origin: "SEED" | "MANUAL" | "GMAIL" | "MCP";
  note: string | null;
};

export type ApplicationDetail = {
  application: Application;
  emails: EmailEvent[];
  history: HistoryEntry[];
};

export type SyncResult = {
  scanned: number;
  imported: number;
  matched: number;
  statusChanges: number;
  notes: string[];
};

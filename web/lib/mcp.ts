import { z } from "zod";
import { STATUSES } from "./types.ts";

/**
 * Servidor MCP mínimo sobre "Streamable HTTP" sin estado: cada POST trae un mensaje JSON-RPC
 * y la respuesta va en JSON. Sin SDK para que se entienda cómo funciona el protocolo.
 */

export type Backend = {
  list(status?: string): Promise<unknown>;
  detail(id: number): Promise<unknown>;
  create(body: Record<string, unknown>): Promise<unknown>;
  patch(id: number, body: Record<string, unknown>): Promise<unknown>;
  setStatus(id: number, status: string, note?: string): Promise<unknown>;
  addEmail(id: number, email: Record<string, unknown>): Promise<unknown>;
  ingestEmail(email: Record<string, unknown>): Promise<unknown>;
  unmatched(): Promise<unknown>;
  syncGmail(): Promise<unknown>;
};

const status = z.enum(STATUSES);
const appFields = {
  company: z.string().min(1).describe("Empresa"),
  role: z.string().min(1).describe("Cargo"),
  source: z.string().optional().describe("Dónde se encontró: Computrabajo, Indeed, LinkedIn..."),
  offerUrl: z.string().optional().describe("Enlace a la oferta"),
  location: z.string().optional(),
  salary: z.string().optional(),
  matchScore: z.number().int().min(0).max(100).optional().describe("Coincidencia con el perfil, 0-100"),
  matchNotes: z.string().optional().describe("Por qué encaja o qué falta"),
  cvSent: z.string().optional().describe("Nombre del CV enviado"),
  appliedAt: z.string().optional().describe("Fecha de postulación, AAAA-MM-DD"),
  nextAction: z.string().optional(),
  notAppliedReason: z.string().optional().describe("Por qué no se postuló automáticamente"),
  emailMatchers: z.string().optional().describe("Palabras o dominios separados por coma para asociar correos"),
};
const email = {
  subject: z.string().min(1),
  sender: z.string().optional(),
  snippet: z.string().optional(),
  receivedAt: z.string().optional().describe("Fecha ISO-8601"),
  gmailMessageId: z.string().optional().describe("Id del mensaje en Gmail, evita duplicados"),
  threadId: z.string().optional(),
};

type Tool = { name: string; description: string; schema: z.ZodObject; run: (b: Backend, a: any) => Promise<unknown> };

export const TOOLS: Tool[] = [
  { name: "list_applications", description: "Lista las postulaciones del tablero, opcionalmente filtradas por estado.",
    schema: z.object({ status: status.optional() }), run: (b, a) => b.list(a.status) },
  { name: "get_application", description: "Detalle de una postulación: datos, correos asociados e historial de estados.",
    schema: z.object({ id: z.number().int() }), run: (b, a) => b.detail(a.id) },
  { name: "create_application", description: "Crea una tarjeta nueva (por defecto en Por postular).",
    schema: z.object({ ...appFields, status: status.optional() }), run: (b, a) => b.create(a) },
  { name: "update_application", description: "Actualiza campos de una postulación; los que no envíes no cambian.",
    schema: z.object({ id: z.number().int(), ...Object.fromEntries(Object.entries(appFields).map(([k, v]) => [k, v.optional()])) }),
    run: (b, { id, ...rest }) => b.patch(id, rest) },
  { name: "set_status", description: "Mueve una postulación a otra columna y deja una nota en el historial.",
    schema: z.object({ id: z.number().int(), status, note: z.string().optional() }), run: (b, a) => b.setStatus(a.id, a.status, a.note) },
  { name: "log_email", description: "Registra un correo. Con applicationId se asocia a esa tarjeta; sin él se clasifica y se asocia solo. Puede mover la tarjeta.",
    schema: z.object({ applicationId: z.number().int().optional(), ...email }),
    run: (b, { applicationId, ...e }) => (applicationId ? b.addEmail(applicationId, e) : b.ingestEmail(e)) },
  { name: "list_unmatched_emails", description: "Correos que no se pudieron asociar a ninguna postulación.",
    schema: z.object({}), run: (b) => b.unmatched() },
  { name: "sync_gmail", description: "Lee Gmail ahora y actualiza estados según las respuestas de las empresas.",
    schema: z.object({}), run: (b) => b.syncGmail() },
];

type RpcRequest = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: any };
type RpcResponse = { jsonrpc: "2.0"; id: string | number | null; result?: unknown; error?: { code: number; message: string } };

const SERVER_INFO = { name: "jobflow", version: "0.1.0" };
const SUPPORTED = ["2025-06-18", "2025-03-26", "2024-11-05"];

export async function handleRpc(msg: RpcRequest, backend: Backend): Promise<RpcResponse | null> {
  const id = msg.id ?? null;
  const ok = (result: unknown): RpcResponse => ({ jsonrpc: "2.0", id, result });
  const fail = (code: number, message: string): RpcResponse => ({ jsonrpc: "2.0", id, error: { code, message } });

  if (msg.id === undefined) return null; // notificación: no lleva respuesta

  switch (msg.method) {
    case "initialize": {
      const asked = msg.params?.protocolVersion;
      return ok({
        protocolVersion: SUPPORTED.includes(asked) ? asked : SUPPORTED[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: "Tablero de postulaciones de empleo. Usa list_applications para ver el estado y log_email o sync_gmail para registrar respuestas de empresas.",
      });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({
        tools: TOOLS.map((t) => ({ name: t.name, description: t.description, inputSchema: z.toJSONSchema(t.schema) })),
      });
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === msg.params?.name);
      if (!tool) return fail(-32602, `Herramienta desconocida: ${msg.params?.name}`);
      const parsed = tool.schema.safeParse(msg.params?.arguments ?? {});
      if (!parsed.success) {
        return ok({ isError: true, content: [{ type: "text", text: `Argumentos inválidos: ${parsed.error.message}` }] });
      }
      try {
        const data = await tool.run(backend, parsed.data);
        return ok({ content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
      } catch (e) {
        return ok({ isError: true, content: [{ type: "text", text: e instanceof Error ? e.message : String(e) }] });
      }
    }
    default:
      return fail(-32601, `Método no soportado: ${msg.method}`);
  }
}

import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { handleRpc, type Backend } from "@/lib/mcp";
import { timingSafeEqual } from "@/lib/session";

export const dynamic = "force-dynamic";

/** El token puede ir como "Authorization: Bearer ..." o como ?key=... (los conectores de Claude solo aceptan una URL). */
function authorized(req: Request): boolean {
  const expected = process.env.MCP_TOKEN;
  if (!expected) return false;
  const bearer = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const key = new URL(req.url).searchParams.get("key");
  const given = bearer || key || "";
  return timingSafeEqual(given, expected);
}

const backend: Backend = {
  list: (s) => api.list(s as never),
  detail: (id) => api.detail(id),
  create: (b) => api.create(b as never, "MCP"),
  patch: (id, b) => api.patch(id, b as never),
  setStatus: (id, s, note) => api.setStatus(id, s as never, note, "MCP"),
  addEmail: (id, e) => api.addEmail(id, e as never, "MCP"),
  ingestEmail: (e) => api.ingestEmail(e as never, "MCP"),
  unmatched: () => api.unmatched(),
  syncGmail: () => api.syncGmail(),
};

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "Token MCP inválido" }, { status: 401 });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON inválido" } }, { status: 400 });
  }
  const batch = Array.isArray(body) ? body : [body];
  const responses = (await Promise.all(batch.map((m) => handleRpc(m as never, backend)))).filter(Boolean);
  if (responses.length === 0) return new NextResponse(null, { status: 202 });
  return NextResponse.json(Array.isArray(body) ? responses : responses[0]);
}

export function GET() {
  return new NextResponse("Este servidor MCP no usa SSE; envía mensajes JSON-RPC por POST.", { status: 405, headers: { Allow: "POST" } });
}

export function DELETE() {
  return new NextResponse(null, { status: 405, headers: { Allow: "POST" } });
}

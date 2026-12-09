import { test } from "node:test";
import assert from "node:assert/strict";
import { handleRpc, type Backend } from "../lib/mcp.ts";

const calls: string[] = [];
const backend: Backend = {
  list: async (s) => (calls.push(`list:${s ?? ""}`), [{ id: 1, company: "Acme" }]),
  detail: async (id) => ({ application: { id } }),
  create: async (b) => ({ id: 9, ...b }),
  patch: async (id, b) => ({ id, ...b }),
  setStatus: async (id, s) => (calls.push(`status:${id}:${s}`), { id, status: s }),
  addEmail: async (id, e) => (calls.push(`email:${id}:${e.subject}`), {}),
  ingestEmail: async (e) => (calls.push(`ingest:${e.subject}`), null),
  unmatched: async () => [],
  syncGmail: async () => ({ scanned: 0 }),
};
const rpc = (method: string, params?: unknown, id: number | undefined = 1) =>
  handleRpc({ jsonrpc: "2.0", id, method, params } as never, backend);

test("initialize negocia la versión del protocolo", async () => {
  const r: any = await rpc("initialize", { protocolVersion: "2025-03-26" });
  assert.equal(r.result.protocolVersion, "2025-03-26");
  assert.equal(r.result.serverInfo.name, "jobflow");
  const r2: any = await rpc("initialize", { protocolVersion: "1999-01-01" });
  assert.equal(r2.result.protocolVersion, "2025-06-18");
});

test("las notificaciones no reciben respuesta", async () => {
  assert.equal(await handleRpc({ jsonrpc: "2.0", method: "notifications/initialized" } as never, backend), null);
});

test("tools/list expone esquemas JSON", async () => {
  const r: any = await rpc("tools/list");
  const names = r.result.tools.map((t: any) => t.name);
  assert.ok(names.includes("set_status") && names.includes("log_email") && names.includes("sync_gmail"));
  const setStatus = r.result.tools.find((t: any) => t.name === "set_status");
  assert.equal(setStatus.inputSchema.type, "object");
  assert.deepEqual(setStatus.inputSchema.required.sort(), ["id", "status"]);
});

test("tools/call valida argumentos y llama al backend", async () => {
  const bad: any = await rpc("tools/call", { name: "set_status", arguments: { id: 1, status: "VOLANDO" } });
  assert.equal(bad.result.isError, true);
  const good: any = await rpc("tools/call", { name: "set_status", arguments: { id: 3, status: "RECHAZADO" } });
  assert.equal(good.result.isError, undefined);
  assert.ok(calls.includes("status:3:RECHAZADO"));
  await rpc("tools/call", { name: "log_email", arguments: { applicationId: 3, subject: "Entrevista" } });
  await rpc("tools/call", { name: "log_email", arguments: { subject: "Gracias por postular" } });
  assert.ok(calls.includes("email:3:Entrevista") && calls.includes("ingest:Gracias por postular"));
});

test("métodos desconocidos devuelven error JSON-RPC", async () => {
  const r: any = await rpc("resources/list");
  assert.equal(r.error.code, -32601);
});

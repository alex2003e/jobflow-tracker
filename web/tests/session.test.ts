import { test } from "node:test";
import assert from "node:assert/strict";
import { createSession, verifySession } from "../lib/session.ts";

test("la sesión firmada se valida y expira", async () => {
  const s = await createSession("secreto");
  assert.equal(await verifySession(s.value, "secreto"), true);
  assert.equal(await verifySession(s.value, "otro"), false);
  assert.equal(await verifySession(s.value.replace(/.$/, "0"), "secreto"), s.value.endsWith("0"));
  assert.equal(await verifySession(s.value, "secreto", Date.now() + 15 * 24 * 3600 * 1000), false);
});

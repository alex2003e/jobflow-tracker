// Carga postulaciones en la API. Uso:
//   API_URL=https://jobflow-api.onrender.com API_KEY=... node scripts/seed.mjs [archivo.json]
// Por defecto lee scripts/seed.json (ignorado por git: tiene datos personales).
// Si no existe, usa scripts/seed.example.json con datos inventados.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const file = process.argv[2] ?? (existsSync(join(here, "seed.json")) ? join(here, "seed.json") : join(here, "seed.example.json"));
const { API_URL, API_KEY } = process.env;
if (!API_URL || !API_KEY) {
  console.error("Define API_URL y API_KEY.");
  process.exit(1);
}

const base = API_URL.replace(/\/$/, "");
const headers = { "Content-Type": "application/json", "X-API-Key": API_KEY, "X-Origin": "SEED" };
const existing = await fetch(`${base}/api/applications`, { headers }).then((r) => r.json());
const key = (a) => `${a.company}|${a.role}`.toLowerCase();
const seen = new Set(existing.map(key));

const items = JSON.parse(readFileSync(file, "utf8"));
let created = 0;
for (const item of items) {
  if (seen.has(key(item))) continue;
  const res = await fetch(`${base}/api/applications`, { method: "POST", headers, body: JSON.stringify(item) });
  if (!res.ok) {
    console.error(`✗ ${item.company}: ${res.status} ${await res.text()}`);
    continue;
  }
  created++;
}
console.log(`${created} postulaciones creadas desde ${file} (${items.length - created} ya existían o fallaron).`);

// PreToolUse(Edit|Write): protege secretos, datos personales y migraciones ya publicadas.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { block, projectDir, readInput, rel } from "./lib.mjs";

const input = readInput();
const file = rel(input.tool_input?.file_path);
if (!file) process.exit(0);

if (/(^|\/)\.env(\.[\w-]+)?$/.test(file) && !file.endsWith(".env.example")) {
  block(`Bloqueado: ${file} guarda secretos. Documenta la variable en .env.example y deja que Ali ponga el valor.`);
}

if (file === "scripts/seed.json") {
  block("Bloqueado: scripts/seed.json tiene los datos reales de Ali. Cámbialo solo si él lo pide de forma explícita.");
}

// Una migración Flyway que ya está en git no se edita: el checksum cambiaría y la API no arrancaría en producción.
if (/^api\/src\/main\/resources\/db\/migration\/V\d+__.+\.sql$/.test(file) && existsSync(`${projectDir()}/${file}`)) {
  let tracked = false;
  try {
    execFileSync("git", ["ls-files", "--error-unmatch", file], { cwd: projectDir(), stdio: "ignore" });
    tracked = true;
  } catch {}
  if (tracked) {
    block(`Bloqueado: ${file} ya está publicada. Crea una migración nueva (V<n+1>__descripcion.sql) en lugar de editarla.`);
  }
}

process.exit(0);

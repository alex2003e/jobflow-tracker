// Stop: antes de terminar, corre las verificaciones de la parte que cambió (web y/o api).
import { execSync } from "node:child_process";
import { projectDir, readInput } from "./lib.mjs";

const input = readInput();
if (input.stop_hook_active) process.exit(0); // ya se pidió corregir una vez; no entrar en bucle

const root = projectDir();
const sh = (cmd, cwd = root) => execSync(cmd, { cwd, stdio: "pipe", encoding: "utf8", timeout: 540_000 });

let changed = [];
try {
  changed = sh("git status --porcelain").split("\n").map((l) => l.slice(3).trim()).filter(Boolean);
} catch {
  process.exit(0);
}

const failures = [];
const run = (label, cmd, cwd) => {
  try {
    sh(cmd, cwd);
  } catch (e) {
    const out = `${e.stdout ?? ""}${e.stderr ?? ""}`.trim().split("\n").slice(-25).join("\n");
    failures.push(`✗ ${label}\n${out}`);
  }
};

if (changed.some((f) => f.startsWith("web/"))) {
  run("web: npm test", "npm test --silent", `${root}/web`);
  run("web: npm run typecheck", "npm run typecheck --silent", `${root}/web`);
}

if (changed.some((f) => f.startsWith("api/"))) {
  let hasMaven = true;
  try {
    sh("mvn -v");
  } catch {
    hasMaven = false;
  }
  if (hasMaven) run("api: mvn verify", "mvn -B -ntp -q verify", `${root}/api`);
  else process.stderr.write("Aviso: Maven no está instalado; la API se verificará en GitHub Actions.\n");
}

if (failures.length) {
  process.stdout.write(
    JSON.stringify({
      decision: "block",
      reason: `Las verificaciones fallaron. Corrígelas antes de terminar:\n\n${failures.join("\n\n")}`,
    }),
  );
}
process.exit(0);

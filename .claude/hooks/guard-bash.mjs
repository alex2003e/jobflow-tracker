// PreToolUse(Bash): frena comandos que romperían las reglas del repo.
import { ATTRIBUTION, block, readInput } from "./lib.mjs";

const cmd = String(readInput().tool_input?.command ?? "");

if (/\bgit\b[^|;&]*\bcommit\b/.test(cmd) || /\bgh\s+pr\s+(create|edit)\b/.test(cmd)) {
  if (ATTRIBUTION.some((re) => re.test(cmd))) {
    block(
      "Bloqueado: el commit o PR incluye atribución a Claude (Co-Authored-By, Claude-Session o 'Generated with Claude'). " +
        "En este repo los commits van solo a nombre de Ali Rayo. Quita esas líneas y vuelve a intentarlo.",
    );
  }
  if (/--author[= ]/.test(cmd) && !/Ali Rayo/.test(cmd)) {
    block("Bloqueado: no cambies el autor de los commits; deben quedar a nombre de Ali Rayo.");
  }
}

if (/\bgit\s+push\b.*(\s--force\b|\s-f\b|\s--force-with-lease\b)/.test(cmd)) {
  block("Bloqueado: no se hace push forzado sobre este repo. Pide a Ali que lo haga si de verdad hace falta.");
}

if (/\bgit\s+add\b/.test(cmd) && /(\.env(?!\.example)\b|seed\.json\b|\s-f\b|--force\b)/.test(cmd)) {
  block("Bloqueado: .env y scripts/seed.json tienen secretos o datos personales y no se versionan. Tampoco uses git add -f.");
}

if (/\brm\s+-[a-z]*r[a-z]*f?\s+(\/|~|\.\s*$|\.\.\/)/.test(cmd)) {
  block("Bloqueado: borrado recursivo fuera de una carpeta concreta del proyecto.");
}

if (/flyway[^|;&]*\b(clean|repair)\b/.test(cmd)) {
  block("Bloqueado: flyway clean/repair destruye o altera el historial de la base de datos. Crea una migración nueva.");
}

process.exit(0);

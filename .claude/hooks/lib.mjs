// Utilidades compartidas por los hooks de Claude Code de este repo.
import { readFileSync } from "node:fs";

export function readInput() {
  try {
    return JSON.parse(readFileSync(0, "utf8") || "{}");
  } catch {
    return {};
  }
}

/** Bloquea la acción: Claude ve el motivo y debe corregir. */
export function block(reason) {
  process.stderr.write(reason.trim() + "\n");
  process.exit(2);
}

export const projectDir = () => process.env.CLAUDE_PROJECT_DIR || process.cwd();

export const rel = (p) => {
  const root = projectDir().replace(/\\/g, "/").replace(/\/$/, "");
  return String(p || "").replace(/\\/g, "/").replace(root + "/", "");
};

/** Trailers y frases de atribución que no deben quedar en commits ni PRs. */
export const ATTRIBUTION = [
  /co-authored-by:\s*claude/i,
  /claude-session:/i,
  /generated with \[?claude/i,
  /noreply@anthropic\.com/i,
];

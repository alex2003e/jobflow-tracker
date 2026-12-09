// PostToolUse(Edit|Write): avisa si quedó un secreto o un dato personal en un archivo que se versiona.
import { readFileSync } from "node:fs";
import { block, projectDir, readInput, rel } from "./lib.mjs";

const input = readInput();
const abs = input.tool_input?.file_path;
const file = rel(abs);
if (!abs || /(^|\/)(\.env(\.[\w-]+)?|seed\.json|node_modules\/.*)$/.test(file) || file.endsWith(".env.example")) process.exit(0);

let text = "";
try {
  text = readFileSync(abs, "utf8");
} catch {
  process.exit(0);
}

const PATTERNS = [
  [/1\/\/0[\w-]{30,}/, "refresh token de Google"],
  [/GOCSPX-[\w-]{20,}/, "client secret de Google OAuth"],
  [/\bya29\.[\w-]{20,}/, "access token de Google"],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}/, "token de GitHub"],
  [/\bsk-(ant-)?[A-Za-z0-9_-]{20,}/, "API key"],
  [/postgres(ql)?:\/\/[^\s:@/]+:[^\s@/]{6,}@/, "cadena de conexión con contraseña"],
  [/\b(npg_|neon_)[A-Za-z0-9]{12,}/, "credencial de Neon"],
  [/\b\d{3}\s?\d{3}\s?\d{4}\b(?=.*(cel|tel|whats))/i, "número de celular"],
  [/c[eé]dula[^\n]{0,20}\b\d{6,10}\b/i, "número de cédula"],
];

const found = PATTERNS.filter(([re]) => re.test(text)).map(([, name]) => name);
if (found.length) {
  block(
    `Revisa ${file}: parece contener ${found.join(", ")}. El repo es público. ` +
      "Mueve el valor a una variable de entorno (y documéntala en .env.example) o bórralo.",
  );
}
process.exit(0);

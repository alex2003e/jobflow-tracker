# JobFlow: instrucciones para Claude Code

Tablero de postulaciones de empleo que se actualiza con Gmail. Monorepo con una API en Java y un front en Next.js.
El repo es **público**: es el portafolio de Ali Rayo. Escribe como si un reclutador fuera a leer cada archivo y cada commit.

Contexto del producto, decisiones y hoja de ruta: @docs/CONTEXTO.md

## Reglas que no se negocian

1. **Commits y PRs solo a nombre de Ali Rayo.** Nada de `Co-Authored-By: Claude`, `Claude-Session:` ni
   "Generated with Claude Code". No cambies el autor. `.claude/settings.json` ya desactiva la atribución y el hook
   `guard-bash.mjs` bloquea el commit si aparece.
2. **Cero secretos y cero datos personales en el repo.** Ni tokens, ni API keys, ni cadenas de conexión, ni
   correos de reclutadores, ni nombres de empresas reales en tests o ejemplos. Los datos reales viven solo en la
   base de datos y en `scripts/seed.json` (ignorado por git). Para ejemplos usa empresas inventadas
   (Acme Pagos, Nodo Logística, Cafeto Labs, Ruta Verde).
3. **No toques** `.env*` (salvo `.env.example`), `scripts/seed.json` ni migraciones Flyway ya publicadas.
   Un cambio de esquema es siempre una migración nueva `V<n+1>__descripcion.sql`.
4. **Gmail es de solo lectura.** El alcance es `gmail.readonly`. No agregues envío, borrado ni etiquetado de correos.
5. **No hagas push forzado** ni reescribas historia publicada. Haz commit o push solo cuando Ali lo pida.
6. **No inventes:** si no puedes compilar o probar algo, dilo. La API se verifica en GitHub Actions si no hay Maven local.

## Estructura

```
api/   Java 21 + Spring Boot 3.3 (Maven). Paquete com.alirayo.jobflow
  domain/   Entidades JPA, enums de estado/tipo de correo/origen, ApplicationService
  gmail/    EmailClassifier (reglas), EmailIngestService (asociar + mover), GmailClient (REST), GmailSyncService
  config/   JobflowProperties, ApiKeyFilter (X-API-Key en /api/**)
  web/      Controllers REST, DTOs (records), ErrorHandler
  resources/db/migration/   Flyway
web/   Next.js 16 + React 19 + TypeScript. Sin Tailwind: CSS Modules + tokens en app/globals.css
  app/page.tsx            Landing pública con demo animada (components/Demo.tsx)
  app/app/page.tsx        Tablero autenticado (components/Board.tsx)
  app/api/board/*         Proxy autenticado hacia la API (la API key nunca llega al navegador)
  app/api/mcp/route.ts    Servidor MCP (JSON-RPC, Streamable HTTP, sin estado); lógica en lib/mcp.ts
  proxy.ts                Protege /app y /api/board (en Next 16 middleware.ts se llama proxy.ts)
  lib/session.ts          Cookie jf_session firmada con HMAC-SHA256
scripts/  seed.mjs + seed.example.json
.github/workflows/  ci.yml (Maven + Node) y gmail-sync.yml (cron)
```

## Comandos

| Qué | Dónde | Comando |
| --- | --- | --- |
| Tests + build API | `api/` | `mvn -B -ntp verify` |
| Correr API | `api/` | `mvn spring-boot:run` (necesita `DATABASE_URL`, `DATABASE_USER`, `DATABASE_PASSWORD`, `API_KEY`) |
| Tests web | `web/` | `npm test` (node --test con `--experimental-strip-types`) |
| Tipos | `web/` | `npm run typecheck` |
| Build web | `web/` | `npm run build` |
| Dev web | `web/` | `npm run dev` |
| Cargar datos | raíz | `API_URL=... API_KEY=... node scripts/seed.mjs` |

## Convenciones

**General**
- Textos de interfaz, mensajes de error, README y commits en **español** (Colombia, tuteo). Identificadores de código en inglés.
- Commits con prefijo convencional en español: `feat: ...`, `fix: ...`, `test: ...`, `docs: ...`, `refactor: ...`, `ci: ...`.
- Cambios pequeños y enfocados. Cada feature trae su test.

**API (Java)**
- DTOs como `record` en `web/Dtos.java`; las entidades no salen por la API.
- Lógica en servicios (`@Transactional`), controllers delgados.
- Todo cambio de estado pasa por `ApplicationService.moveTo(...)` para que quede en `status_change` con su `ChangeOrigin`.
- Estados finales (`RECHAZADO`, `DESCARTADO`) nunca se cambian por correo; solo de forma manual.
- Nuevas reglas del clasificador: agrégalas en `EmailClassifier` respetando la prioridad
  RECHAZO > ENTREVISTA > PRUEBA > ACCION_REQUERIDA > AVANCE > RECIBIDA > OTRO, y suma casos a `EmailClassifierTest`.
- Tests de API con MockMvc + H2 en modo PostgreSQL (`src/test/resources/application.yml`).
- Si agregas una dependencia, explica por qué en el commit.

**Web (TypeScript)**
- `lib/api.ts` es `server-only`: nada que use `API_KEY` puede importarse desde un componente cliente.
- Validación de entrada con zod 4. En `lib/mcp.ts` el JSON Schema de cada herramienta sale de `z.toJSONSchema`.
- Imports relativos entre archivos de `lib/` con extensión `.ts` (los tests corren en Node sin bundler).
- Estilos: CSS Modules + variables de `globals.css` (`--signal`, `--s-*` por estado). Respeta `prefers-reduced-motion`,
  foco visible y diseño usable desde 360 px. Fuente: Schibsted Grotesk autoalojada (`@fontsource-variable`).
- Nada de mayúsculas sostenidas en etiquetas, ni "→" decorativo en cada enlace, ni tarjetas con degradados.

**MCP**
- Una herramienta nueva necesita: esquema zod, descripción clara en español de cuándo usarla, implementación vía
  el tipo `Backend` y un caso en `tests/mcp.test.ts`.
- Los cambios hechos por MCP se registran con origen `MCP`.

## Definición de terminado

- [ ] Tests y typecheck en verde en la parte que tocaste (el hook `verify-on-stop.mjs` lo corre al terminar).
- [ ] Sin secretos ni datos reales (el hook `scan-secrets.mjs` revisa cada archivo editado).
- [ ] README o `docs/CONTEXTO.md` actualizados si cambió algo de despliegue, variables o decisiones.
- [ ] Variables nuevas documentadas en `web/.env.example` y/o `render.yaml`.

## Hooks de este repo (`.claude/hooks/`)

| Hook | Cuándo | Qué hace |
| --- | --- | --- |
| `guard-bash.mjs` | Antes de cada comando | Bloquea atribución a Claude en commits/PRs, cambio de autor, push forzado, `git add` de `.env`/`seed.json`, `flyway clean` |
| `guard-files.mjs` | Antes de editar | Protege `.env*`, `scripts/seed.json` y migraciones ya versionadas |
| `scan-secrets.mjs` | Después de editar | Detecta tokens de Google/GitHub, API keys, cadenas de conexión, cédulas o celulares |
| `verify-on-stop.mjs` | Al terminar el turno | Corre tests/typecheck de `web/` y `mvn verify` de `api/` si cambiaron; si fallan, sigue trabajando |

Además, `.githooks/commit-msg` limpia cualquier atribución en commits hechos a mano.
Actívalo una vez con `git config core.hooksPath .githooks`.

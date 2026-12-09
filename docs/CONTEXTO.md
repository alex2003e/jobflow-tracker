# Contexto del proyecto

## Por qué existe

Ali Rayo es backend developer en Medellín (Node.js, NestJS, TypeScript, Python, AWS serverless, Terraform) y está
buscando empleo. Llevaba sus postulaciones en un tablero hecho a mano y revisaba Gmail para saber en qué iba cada
proceso. JobFlow automatiza eso y, al mismo tiempo, es un proyecto de portafolio para demostrar tecnologías que
aparecen en ofertas y que él aún no tenía en un repo público:

| Tecnología | Por qué |
| --- | --- |
| Java 21 + Spring Boot 3 | Muchas ofertas en Colombia (banca, consultoras) piden Java/Spring |
| PostgreSQL + Flyway | Migraciones versionadas y modelo relacional con historial |
| Gmail API (OAuth) | Integración real con un servicio de Google |
| Model Context Protocol | Un agente de IA opera el sistema con herramientas propias |
| GitHub Actions, Render, Vercel | CI/CD y despliegue en tres plataformas |

## Quién lo usa

- **Ali**, desde el tablero web (con contraseña) y desde Claude por MCP.
- **Reclutadores y visitantes**, desde la landing pública: ven una demo animada con datos inventados y el código.

## Dominio

**Postulación (`job_application`)**: una oferta concreta en una empresa. Campos clave:
- `matchScore` (0–100) y `matchNotes`: qué tanto encaja con el perfil de Ali y por qué.
- `notAppliedReason`: por qué una oferta no se postuló sola (pide inglés B2, pide cédula en un formulario, presencial en Bogotá, falta crear cuenta en el portal...).
- `cvSent`: nombre del archivo del CV enviado.
- `nextAction`: lo siguiente que hay que hacer.
- `emailMatchers`: palabras separadas por coma que identifican los correos de esa empresa (`nequi,buk`).

**Estados**

| Estado | En el tablero | Significa |
| --- | --- | --- |
| `POR_POSTULAR` | Por postular | Oferta encontrada, sin enviar |
| `ACCION_PENDIENTE` | Te toca a ti | Falta algo de Ali: confirmar correo, prueba, formulario |
| `POSTULADO` | Postulado | Enviada, esperando respuesta |
| `EN_PROGRESO` | En progreso | Hubo avance: prueba, entrevista |
| `RECHAZADO` | Rechazado | La empresa cerró el proceso (final) |
| `DESCARTADO` | Descartado | Se decidió no seguir (final) |

**Tipos de correo y efecto**

| Tipo | Efecto en la tarjeta |
| --- | --- |
| `RECHAZO` | → Rechazado, borra la próxima acción |
| `ENTREVISTA` | → En progreso, próxima acción "Preparar entrevista: ..." |
| `PRUEBA` | → En progreso, próxima acción "Presentar prueba: ..." |
| `ACCION_REQUERIDA` | → Te toca a ti, próxima acción "Responder correo: ..." |
| `AVANCE` | → En progreso |
| `RECIBIDA` | → Postulado, solo si estaba en Por postular |
| `OTRO` | Se guarda, no mueve nada |

Los correos nunca mueven una tarjeta en estado final. Cada movimiento queda en `status_change` con su origen
(`GMAIL`, `MANUAL`, `MCP`, `SEED`).

## Decisiones tomadas

| Decisión | Motivo |
| --- | --- |
| Monorepo `api/` + `web/` | Un solo repo para mostrar en el portafolio; CI único |
| Gmail por REST con `RestClient`, sin la librería de Google | Menos dependencias y se ve el flujo OAuth completo |
| Clasificador por reglas (regex sobre texto sin tildes) | Predecible, testeable y sin costo; un modelo de IA puede venir después |
| Servidor MCP escrito a mano en Next.js | Los SDK de MCP para Next estaban en transición de versión; JSON-RPC sin estado es poco código y fácil de testear |
| La API key solo vive en el servidor de Next | El navegador habla con `/api/board/*`, que valida la sesión y reenvía |
| Sesión con cookie HMAC en vez de un proveedor de auth | Un solo usuario; no hace falta base de usuarios |
| Datos reales fuera del repo | El repo es público; los datos van a Neon con `scripts/seed.mjs` |
| Fuente autoalojada | `next/font/google` falla en entornos sin salida a Google Fonts |
| Sin atribución de IA en commits | Decisión de Ali: el repo y su historial van solo a su nombre |

## Despliegue (estado)

- [x] Código y CI escritos
- [ ] Repo publicado en github.com/alex2003e/jobflow-tracker
- [ ] Primer CI en verde (la API nunca se ha compilado fuera de GitHub Actions)
- [ ] Neon creado
- [ ] API en Render
- [ ] Credenciales OAuth de Gmail y refresh token
- [ ] Web en Vercel
- [ ] Secretos `API_URL` y `API_KEY` en GitHub para la sincronización programada
- [ ] Datos cargados con `scripts/seed.mjs`
- [ ] Conector MCP agregado en Claude

## Hoja de ruta

1. Poner el CI en verde y desplegar.
2. Pantalla de "correos sin asociar" en el tablero, con botón para asignarlos a una tarjeta.
3. Crear postulaciones desde el tablero (hoy solo por API o MCP).
4. Estadísticas: postulaciones por semana, tasa de respuesta por portal, tiempo hasta primera respuesta.
5. Tests de integración con Testcontainers (PostgreSQL real) en CI.
6. Clasificador asistido por IA para los correos que las reglas marcan como `OTRO`.
7. Cache de sesión y ETag en la lista para que el tablero cargue más rápido.

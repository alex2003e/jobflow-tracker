# JobFlow

Tablero de postulaciones que se actualiza solo con las respuestas de los reclutadores.
Una API en **Java 21 + Spring Boot 3** lee Gmail, clasifica cada correo (rechazo, entrevista, prueba técnica,
acción pendiente, avance o recibido) y mueve la postulación correspondiente. Un front en **Next.js** muestra el
tablero y expone un **servidor MCP** para que Claude pueda buscar, crear y actualizar postulaciones.

La página pública tiene una demo animada con datos inventados. El tablero real requiere sesión.

```
Gmail ──► API Spring Boot ──► PostgreSQL ◄── Next.js (tablero + /api/mcp) ◄── Claude
  ▲          │ clasificador por reglas            ▲
  └──────────┘ GitHub Actions (cron)              └── navegador con sesión
```

## Estructura

| Carpeta | Qué hay |
| --- | --- |
| `api/` | Spring Boot 3.3, JPA, Flyway, filtro `X-API-Key`, cliente REST de Gmail, tests con MockMvc + H2 |
| `web/` | Next.js 16 (App Router), landing con demo, tablero con arrastrar y soltar, detalle por tarjeta, servidor MCP |
| `scripts/` | `seed.mjs` para cargar postulaciones; `seed.example.json` con datos de ejemplo |
| `.github/workflows/` | CI (Maven + Node) y sincronización programada con Gmail |

### Estados

`POR_POSTULAR` → `ACCION_PENDIENTE` (te toca a ti) → `POSTULADO` → `EN_PROGRESO` → `RECHAZADO` / `DESCARTADO`.
Los correos solo mueven tarjetas hacia adelante y nunca reabren una tarjeta rechazada o descartada.
Cada cambio queda en el historial con su origen: `GMAIL`, `MANUAL`, `MCP` o `SEED`.

### Cómo se clasifica un correo

Reglas sobre asunto + remitente + fragmento, sin tildes y en minúsculas, en este orden de prioridad:
rechazo > entrevista > prueba > acción requerida > avance > recibida. El correo se asocia a la postulación cuyo
campo `emailMatchers` (palabras separadas por comas, por ejemplo `nequi,buk`) aparezca en el texto.
Los correos sin postulación quedan en `/api/emails/unmatched` para revisarlos.

## Desarrollo local

```bash
# API (necesita PostgreSQL; los tests usan H2 en memoria)
cd api
mvn verify
DATABASE_URL=jdbc:postgresql://localhost:5432/jobflow DATABASE_USER=postgres DATABASE_PASSWORD=postgres \
API_KEY=dev-key mvn spring-boot:run

# Web
cd web
cp .env.example .env.local   # API_URL=http://localhost:8080, API_KEY=dev-key, etc.
npm install
npm run dev
```

## Despliegue

### 1. Base de datos (Neon)

Crea un proyecto en [neon.tech](https://neon.tech). Del *connection string* que te da Neon
(`postgresql://usuario:clave@host/db?sslmode=require`) separa los datos así:

- `DATABASE_URL` = `jdbc:postgresql://host/db?sslmode=require`
- `DATABASE_USER` = `usuario`
- `DATABASE_PASSWORD` = `clave`

Flyway crea las tablas al arrancar la API.

### 2. API (Render)

En Render: *New → Blueprint* y elige este repositorio; `render.yaml` crea el servicio Docker `jobflow-api`.
Llena las variables marcadas como pendientes (las de Neon y las de Gmail). Render genera `API_KEY`; cópiala,
porque la usan Vercel y GitHub Actions. Comprueba que `https://<tu-servicio>.onrender.com/actuator/health`
responde `UP`.

### 3. Gmail (Google Cloud)

1. En [console.cloud.google.com](https://console.cloud.google.com) crea un proyecto y habilita **Gmail API**.
2. *Pantalla de consentimiento OAuth*: tipo externo, agrega tu correo como usuario de prueba y el alcance
   `https://www.googleapis.com/auth/gmail.readonly`. Publica la app en producción para que el token no venza a los 7 días.
3. *Credenciales → Crear ID de cliente OAuth* de tipo **Aplicación web**, con
   `https://developers.google.com/oauthplayground` como URI de redirección.
4. En el [OAuth Playground](https://developers.google.com/oauthplayground) abre el engranaje, marca
   *Use your own OAuth credentials* y pega el ID y el secreto. Autoriza el alcance `gmail.readonly`
   y cambia el código por tokens. Copia el **refresh token**.
5. En Render define `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` y `GMAIL_REFRESH_TOKEN`.
   Opcionales: `GMAIL_QUERY` (búsqueda de Gmail) y `GMAIL_MAX_MESSAGES`.

La API solo pide permiso de lectura. Nunca envía ni borra correos.

### 4. Web (Vercel)

Importa el repositorio en Vercel con **Root Directory = `web`** y define:

| Variable | Valor |
| --- | --- |
| `API_URL` | URL de Render |
| `API_KEY` | la misma de Render |
| `APP_PASSWORD` | contraseña para entrar al tablero |
| `SESSION_SECRET` | cadena aleatoria larga (`openssl rand -hex 32`) |
| `MCP_TOKEN` | otra cadena aleatoria larga, para Claude |
| `NEXT_PUBLIC_GMAIL_USER` | opcional: tu Gmail, para abrir los hilos con la cuenta correcta |

### 5. Sincronización programada

En GitHub, *Settings → Secrets and variables → Actions*, crea `API_URL` y `API_KEY`. El workflow
`Sincronizar Gmail` corre de lunes a sábado a las 7:17, 12:17 y 17:17 (hora de Colombia) y también se
puede lanzar a mano. El botón *Sincronizar Gmail* del tablero hace lo mismo al instante.

### 6. Cargar postulaciones

```bash
API_URL=https://<tu-servicio>.onrender.com API_KEY=<clave> node scripts/seed.mjs
```

Lee `scripts/seed.json` si existe (está en `.gitignore`) o, si no, `scripts/seed.example.json`.
No crea duplicados de empresa + cargo.

## Conectar Claude por MCP

El servidor MCP vive en `https://<tu-app>.vercel.app/api/mcp` (Streamable HTTP, sin estado). Acepta el token
como `Authorization: Bearer <MCP_TOKEN>` o, para clientes que solo piden una URL, como `?key=<MCP_TOKEN>`.

En Claude: *Configuración → Conectores → Agregar conector personalizado* y pega
`https://<tu-app>.vercel.app/api/mcp?key=<MCP_TOKEN>`.

| Herramienta | Para qué |
| --- | --- |
| `list_applications` | Listar postulaciones, opcionalmente por estado |
| `get_application` | Detalle con correos e historial |
| `create_application` | Registrar una oferta nueva con match y motivo |
| `update_application` | Cambiar enlace, CV enviado, próxima acción, etc. |
| `set_status` | Mover una tarjeta con nota |
| `log_email` | Registrar un correo y dejar que el clasificador actúe |
| `list_unmatched_emails` | Ver correos que no se asociaron a ninguna postulación |
| `sync_gmail` | Lanzar la sincronización con Gmail |

## Privacidad

El repositorio es público, pero no contiene datos personales: las postulaciones viven solo en la base de datos,
la API exige `X-API-Key`, el tablero exige sesión y el MCP exige su propio token.

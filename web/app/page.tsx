import Link from "next/link";
import Demo from "@/components/Demo";
import styles from "./landing.module.css";

const REPO = "https://github.com/alex2003e/jobflow-tracker";

const PIPELINE = [
  {
    title: "Lee el correo",
    body: "Un job de GitHub Actions llama a la API cada pocas horas. La API consulta Gmail con OAuth de solo lectura y trae los correos nuevos de reclutadores y portales de empleo.",
    tech: "Gmail API · gmail.readonly",
  },
  {
    title: "Clasifica la respuesta",
    body: "Un clasificador por reglas distingue rechazo, entrevista, prueba técnica, acción pendiente, avance y confirmación de recibido. Luego asocia el correo con su postulación por remitente y asunto.",
    tech: "Java 21 · Spring Boot 3",
  },
  {
    title: "Mueve la tarjeta y guarda el porqué",
    body: "El estado cambia solo cuando el correo lo justifica, y cada cambio queda en el historial con su origen: Gmail, manual o Claude. Un rechazo es final; nada lo reabre.",
    tech: "PostgreSQL · Flyway · JPA",
  },
  {
    title: "Lo ves tú y lo opera Claude",
    body: "El tablero muestra cada postulación con su oferta, el CV enviado, los correos y lo que falta hacer. El mismo backend se expone como servidor MCP para que Claude busque y registre ofertas.",
    tech: "Next.js · MCP",
  },
];

const STACK = [
  ["Java 21 + Spring Boot 3", "API REST, validación, filtros de seguridad y tests con MockMvc"],
  ["PostgreSQL + Flyway", "Esquema versionado; historial de cambios de estado por postulación"],
  ["Gmail API", "OAuth con refresh token, consultas por búsqueda y deduplicación por id de mensaje"],
  ["Next.js 16 + React 19", "Tablero con arrastrar y soltar, sesión firmada con HMAC"],
  ["Model Context Protocol", "Servidor JSON-RPC propio con 8 herramientas para Claude"],
  ["GitHub Actions, Render, Vercel", "CI en cada push, sincronización programada y despliegue continuo"],
];

export default function Landing() {
  return (
    <div className={styles.page}>
      <header className={styles.nav}>
        <Link href="/" className={styles.logo}>
          <span className={styles.mark} aria-hidden="true" />
          JobFlow
        </Link>
        <nav aria-label="Secciones">
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#stack">Stack</a>
          <a href={REPO}>Código</a>
          <Link href="/login" className="btn">Entrar</Link>
        </nav>
      </header>

      <main>
        <section className={styles.hero}>
          <div className={styles.heroText}>
            <h1>Cada respuesta de un reclutador mueve su tarjeta sola.</h1>
            <p className={styles.lede}>
              JobFlow lee mi Gmail, entiende si una empresa me rechazó, me citó a entrevista o me pidió una prueba,
              y actualiza el tablero donde sigo mis postulaciones. Lo construí para mi propia búsqueda de empleo
              y para practicar Java y Spring Boot en un proyecto real.
            </p>
            <div className={styles.cta}>
              <a href={REPO} className="btn primary">Ver el código en GitHub</a>
              <a href="#como-funciona" className="btn">Cómo funciona</a>
            </div>
          </div>
          <div className={styles.heroDemo}>
            <Demo />
          </div>
        </section>

        <section id="como-funciona" className={styles.section}>
          <h2>Del correo al tablero en cuatro pasos</h2>
          <ol className={styles.pipeline}>
            {PIPELINE.map((p) => (
              <li key={p.title}>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
                <span className={styles.tech}>{p.tech}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className={`${styles.section} ${styles.split}`}>
          <div>
            <h2>Cada tarjeta guarda la historia completa</h2>
            <p className="muted">
              Al abrir una postulación se ve el enlace de la oferta, qué versión del CV envié, el porcentaje de
              coincidencia con mi perfil, los correos asociados y cada cambio de estado con su motivo. Si una oferta
              quedó sin postular, la tarjeta dice por qué: inglés B2, cédula requerida, presencial en Bogotá.
            </p>
          </div>
          <article className={styles.detail} aria-label="Ejemplo de detalle de postulación con datos inventados">
            <header>
              <div>
                <strong>Acme Pagos</strong>
                <span className="muted">Backend Node.js · Remoto Colombia</span>
              </div>
              <span className={styles.badge} data-s="EN_PROGRESO">En progreso</span>
            </header>
            <dl>
              <div><dt>Coincidencia</dt><dd>86 %</dd></div>
              <div><dt>CV enviado</dt><dd>CV_Backend_Dic2026.pdf</dd></div>
              <div><dt>Próxima acción</dt><dd>Presentar prueba técnica antes del viernes</dd></div>
            </dl>
            <ul className={styles.timeline}>
              <li><b>Gmail</b> Prueba técnica recibida, pasa a En progreso</li>
              <li><b>Gmail</b> Postulación recibida</li>
              <li><b>Claude</b> Oferta creada desde el portal de empleo</li>
            </ul>
            <p className={styles.sampleNote}>Datos de ejemplo</p>
          </article>
        </section>

        <section id="stack" className={styles.section}>
          <h2>Stack</h2>
          <dl className={styles.stack}>
            {STACK.map(([name, what]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className={styles.footer}>
        <span>
          Hecho por <a href="https://github.com/alex2003e">Ali Rayo</a>, backend developer en Medellín.
        </span>
        <span className="muted">Los datos reales del tablero solo son visibles con sesión.</span>
      </footer>
    </div>
  );
}

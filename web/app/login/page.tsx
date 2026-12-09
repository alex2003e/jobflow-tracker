import styles from "./login.module.css";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  return (
    <main className={styles.wrap}>
      <form className={styles.card} method="post" action="/api/auth/login">
        <a href="/" className={styles.back}>← Volver a la demo</a>
        <h1>Entrar al tablero</h1>
        <p className="muted">El tablero real tiene datos personales. Si solo quieres ver cómo funciona, la demo de la página de inicio usa datos de ejemplo.</p>
        <label htmlFor="password">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus />
        <input type="hidden" name="next" value={next ?? "/app"} />
        {error && <p className={styles.error} role="alert">Contraseña incorrecta. Inténtalo de nuevo.</p>}
        <button className="btn primary" type="submit">Entrar</button>
      </form>
    </main>
  );
}

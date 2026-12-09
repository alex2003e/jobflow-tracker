import type { Metadata } from "next";
import "@fontsource-variable/schibsted-grotesk";
import "./globals.css";

export const metadata: Metadata = {
  title: "JobFlow — tablero de postulaciones que se actualiza con tu correo",
  description:
    "Proyecto de Ali Rayo: API en Java 21 + Spring Boot que lee Gmail, clasifica las respuestas de los reclutadores y mueve cada postulación en un tablero Next.js, con servidor MCP para Claude.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}

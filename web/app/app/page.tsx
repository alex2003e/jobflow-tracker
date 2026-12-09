import type { Metadata } from "next";
import Board from "@/components/Board";
import { api } from "@/lib/api";
import type { Application } from "@/lib/types";

export const metadata: Metadata = { title: "Tablero — JobFlow", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AppPage() {
  let apps: Application[] = [];
  let error: string | null = null;
  try {
    apps = await api.list();
  } catch (e) {
    error = e instanceof Error ? e.message : "No se pudo cargar el tablero";
  }
  return <Board initial={apps} loadError={error} />;
}

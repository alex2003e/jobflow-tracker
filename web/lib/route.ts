import { NextResponse } from "next/server";
import { ApiError } from "./api";

/** Envuelve un handler y convierte errores de la API en respuestas JSON legibles. */
export function handle<T>(fn: () => Promise<T>) {
  return fn()
    .then((data) => NextResponse.json(data ?? null))
    .catch((e: unknown) => {
      const status = e instanceof ApiError ? e.status : 500;
      const message = e instanceof Error ? e.message : "Error inesperado";
      return NextResponse.json({ error: message }, { status });
    });
}

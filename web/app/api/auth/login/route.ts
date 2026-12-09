import { NextResponse } from "next/server";
import { createSession, SESSION_COOKIE, timingSafeEqual } from "@/lib/session";

export async function POST(req: Request) {
  const form = await req.formData();
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "/app");
  const expected = process.env.APP_PASSWORD;
  const secret = process.env.SESSION_SECRET;
  const target = new URL(next.startsWith("/") && !next.startsWith("//") ? next : "/app", req.url);
  if (!expected || !secret || !timingSafeEqual(password, expected)) {
    const back = new URL("/login", req.url);
    back.searchParams.set("error", "1");
    back.searchParams.set("next", target.pathname);
    return NextResponse.redirect(back, 303);
  }
  const s = await createSession(secret);
  const res = NextResponse.redirect(target, 303);
  res.cookies.set(SESSION_COOKIE, s.value, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: s.maxAge });
  return res;
}

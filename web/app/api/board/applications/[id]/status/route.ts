import { api } from "@/lib/api";
import { handle } from "@/lib/route";
import { STATUSES, type Status } from "@/lib/types";
import { NextResponse } from "next/server";

type Ctx = { params: Promise<{ id: string }> };

export const POST = async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  const { status, note } = (await req.json()) as { status: Status; note?: string };
  if (!STATUSES.includes(status)) return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
  return handle(() => api.setStatus(Number(id), status, note));
};

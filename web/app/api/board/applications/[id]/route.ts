import { api } from "@/lib/api";
import { handle } from "@/lib/route";

type Ctx = { params: Promise<{ id: string }> };

export const GET = async (_req: Request, { params }: Ctx) => {
  const { id } = await params;
  return handle(() => api.detail(Number(id)));
};

export const PATCH = async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  const body = await req.json();
  return handle(() => api.patch(Number(id), body));
};

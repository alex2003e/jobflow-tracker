import { api } from "@/lib/api";
import { handle } from "@/lib/route";

export const GET = () => handle(() => api.list());
export const POST = async (req: Request) => {
  const body = await req.json();
  return handle(() => api.create(body));
};

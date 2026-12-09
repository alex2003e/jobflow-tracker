import { api } from "@/lib/api";
import { handle } from "@/lib/route";

export const POST = () => handle(() => api.syncGmail());

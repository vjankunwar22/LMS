import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import { verifyLocalToken } from "./local-auth-utils";

export type UnifiedUser = {
  id: number;
  name: string | null;
  email: string | null;
  role: string;
  status: string;
  avatar?: string | null;
  authType: "local";
};

export type TrpcContext = {
  req: Request;
  resHeaders: Headers;
  user?: UnifiedUser;
};

export async function createContext(
  opts: FetchCreateContextFnOptions,
): Promise<TrpcContext> {
  const ctx: TrpcContext = { req: opts.req, resHeaders: opts.resHeaders };

  try {
    const localUser = await verifyLocalToken(opts.req.headers);
    if (localUser) {
      ctx.user = {
        id: localUser.id,
        name: localUser.name,
        email: localUser.email,
        role: localUser.role,
        status: localUser.status,
        avatar: null,
        authType: "local",
      };
    }
  } catch {
    // ignore
  }

  return ctx;
}

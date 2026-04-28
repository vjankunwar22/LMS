import jwt from "jsonwebtoken";
import type { LocalUser } from "../generated/prisma/client";
import { prisma } from "./queries/prisma";

const JWT_SECRET = process.env.APP_SECRET || "library-management-secret";

export function signLocalToken(userId: number): string {
  return jwt.sign({ userId, type: "local" }, JWT_SECRET, { expiresIn: "30d" });
}

export async function verifyLocalToken(headers: Headers): Promise<LocalUser | null> {
  const authHeader = headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET, { clockTolerance: 60 }) as {
      userId: number;
      type: string;
    };

    if (payload.type !== "local") return null;

    const user = await prisma.localUser.findUnique({ where: { id: payload.userId } });
    if (!user || user.status !== "active") return null;

    return user;
  } catch {
    return null;
  }
}

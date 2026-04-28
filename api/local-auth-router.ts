import { z } from "zod";
import { compareSync, hashSync } from "bcryptjs";
import { createRouter, publicQuery } from "./middleware";
import { signLocalToken } from "./local-auth-utils";
import { TRPCError } from "@trpc/server";
import { prisma } from "./queries/prisma";

export const localAuthRouter = createRouter({
  register: publicQuery
    .input(
      z.object({
        name: z.string().min(2).max(255),
        email: z.string().email(),
        password: z.string().min(6),
        role: z.enum(["student", "teacher"]).optional().default("student"),
      }),
    )
    .mutation(async ({ input }) => {
      const existing = await prisma.localUser.findUnique({ where: { email: input.email } });
      if (existing) {
        throw new TRPCError({ code: "CONFLICT", message: "Email already registered" });
      }

      const passwordHash = hashSync(input.password, 10);
      const user = await prisma.localUser.create({
        data: {
          name: input.name,
          email: input.email,
          passwordHash,
          role: input.role,
          status: "active",
        },
      });

      const token = signLocalToken(user.id);
      return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
    }),

  login: publicQuery
    .input(
      z.object({
        email: z.string().email(),
        password: z.string(),
      }),
    )
    .mutation(async ({ input }) => {
      const user = await prisma.localUser.findUnique({ where: { email: input.email } });

      if (!user || !compareSync(input.password, user.passwordHash)) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid email or password" });
      }
      if (user.status !== "active") {
        throw new TRPCError({ code: "FORBIDDEN", message: "Account is inactive" });
      }

      const token = signLocalToken(user.id);
      return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
    }),

  me: publicQuery.query(async ({ ctx }) => {
    if (!ctx.user) return null;
    const user = await prisma.localUser.findUnique({ where: { id: ctx.user.id } });
    if (!user) return null;

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      authType: "local" as const,
    };
  }),
});

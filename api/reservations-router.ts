import { z } from "zod";
import { createRouter, publicQuery, authedQuery, staffQuery } from "./middleware";
import { prisma } from "./queries/prisma";
import { TRPCError } from "@trpc/server";

const RESERVATION_EXPIRY_DAYS = 2;

export const reservationsRouter = createRouter({
  list: publicQuery
    .input(
      z
        .object({
          userId: z.number().optional(),
          userType: z.enum(["local"]).optional(),
          status: z.enum(["active", "fulfilled", "cancelled", "expired"]).optional(),
          page: z.number().min(1).default(1),
          limit: z.number().min(1).max(100).default(10),
        })
        .optional(),
    )
    .query(async ({ input }) => {
      const page = input?.page ?? 1;
      const limit = input?.limit ?? 10;
      const skip = (page - 1) * limit;
      const where = {
        ...(input?.userId ? { userId: input.userId } : {}),
        userType: "local" as const,
        ...(input?.status ? { status: input.status } : {}),
      };

      const [resList, total] = await Promise.all([
        prisma.reservation.findMany({ where, include: { book: true }, orderBy: { reservationDate: "desc" }, skip, take: limit }),
        prisma.reservation.count({ where }),
      ]);

      const userIds = [...new Set(resList.map((r) => r.userId))];
      const users = userIds.length
        ? await prisma.localUser.findMany({
            where: { id: { in: userIds } },
            select: { id: true, name: true, email: true },
          })
        : [];
      const userMap = new Map(users.map((u) => [u.id, u]));

      return {
        reservations: resList.map((res) => ({
          ...res,
          bookTitle: res.book?.title ?? "Unknown",
          bookAuthor: res.book?.author ?? "Unknown",
          coverImage: res.book?.coverImage,
          userName: userMap.get(res.userId)?.name ?? "Unknown",
          userEmail: userMap.get(res.userId)?.email ?? "",
        })),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }),

  myReservations: authedQuery
    .input(
      z
        .object({
          status: z.enum(["active", "fulfilled", "cancelled", "expired"]).optional(),
          page: z.number().min(1).default(1),
          limit: z.number().min(1).max(100).default(10),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const page = input?.page ?? 1;
      const limit = input?.limit ?? 10;
      const skip = (page - 1) * limit;
      const where = {
        userId: ctx.user.id,
        userType: "local" as const,
        ...(input?.status ? { status: input.status } : {}),
      };

      const [resList, total] = await Promise.all([
        prisma.reservation.findMany({ where, include: { book: true }, orderBy: { reservationDate: "desc" }, skip, take: limit }),
        prisma.reservation.count({ where }),
      ]);

      return {
        reservations: resList.map((res) => ({
          ...res,
          bookTitle: res.book?.title ?? "Unknown",
          bookAuthor: res.book?.author ?? "Unknown",
          coverImage: res.book?.coverImage,
        })),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }),

  create: authedQuery
    .input(z.object({ bookId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await prisma.reservation.findFirst({
        where: { userId: ctx.user.id, userType: "local", bookId: input.bookId, status: "active" },
      });
      if (existing) {
        throw new TRPCError({ code: "CONFLICT", message: "You already have an active reservation for this book" });
      }

      const book = await prisma.book.findUnique({ where: { id: input.bookId } });
      if (!book) throw new TRPCError({ code: "NOT_FOUND", message: "Book not found" });

      const now = new Date();
      const expiryDate = new Date(now.getTime() + RESERVATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
      const reservation = await prisma.reservation.create({
        data: {
          userId: ctx.user.id,
          userType: "local",
          bookId: input.bookId,
          reservationDate: now,
          expiryDate,
          status: "active",
        },
      });

      return { id: reservation.id, bookId: input.bookId, expiryDate, status: "active" };
    }),

  cancel: authedQuery.input(z.object({ id: z.number() })).mutation(async ({ ctx, input }) => {
    const res = await prisma.reservation.findUnique({ where: { id: input.id } });
    if (!res) throw new TRPCError({ code: "NOT_FOUND", message: "Reservation not found" });
    if (res.userId !== ctx.user.id || res.userType !== "local") {
      throw new TRPCError({ code: "FORBIDDEN", message: "Not your reservation" });
    }

    await prisma.reservation.update({ where: { id: input.id }, data: { status: "cancelled" } });
    return { success: true };
  }),

  fulfill: staffQuery.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
    await prisma.reservation.update({ where: { id: input.id }, data: { status: "fulfilled" } });
    return { success: true };
  }),
});

import { z } from "zod";
import { createRouter, authedQuery, staffQuery } from "./middleware";
import { prisma } from "./queries/prisma";
import { TRPCError } from "@trpc/server";

export const usersRouter = createRouter({
  list: staffQuery
    .input(
      z
        .object({
          search: z.string().optional(),
          page: z.number().min(1).default(1),
          limit: z.number().min(1).max(100).default(20),
        })
        .optional(),
    )
    .query(async ({ input }) => {
      const page = input?.page ?? 1;
      const limit = input?.limit ?? 20;
      const skip = (page - 1) * limit;

      const where = input?.search?.trim()
        ? {
            OR: [
              { name: { contains: input.search.trim(), mode: "insensitive" as const } },
              { email: { contains: input.search.trim(), mode: "insensitive" as const } },
            ],
          }
        : undefined;

      const [users, total] = await Promise.all([
        prisma.localUser.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            status: true,
            createdAt: true,
          },
        }),
        prisma.localUser.count({ where }),
      ]);

      return {
        users,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }),

  search: staffQuery
    .input(
      z.object({
        query: z.string().min(1),
        limit: z.number().min(1).max(20).default(6),
      }),
    )
    .query(async ({ input }) => {
      const q = input.query.trim();
      if (!q) return { users: [] };

      const users = await prisma.localUser.findMany({
        where: {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        },
        orderBy: { name: "asc" },
        take: input.limit,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });

      return { users };
    }),

  getById: authedQuery.input(z.object({ id: z.number() })).query(async ({ input, ctx }) => {
    const canViewAnyUser = ctx.user.role === "staff" || ctx.user.role === "admin";
    if (!canViewAnyUser && ctx.user.id !== input.id) {
      throw new TRPCError({ code: "FORBIDDEN", message: "You can only view your own profile." });
    }

    const user = await prisma.localUser.findUnique({
      where: { id: input.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
    }

    const [borrowedCount, finesCount] = await Promise.all([
      prisma.borrowRecord.count({ where: { userId: user.id, status: "borrowed" } }),
      prisma.fine.count({ where: { userId: user.id, paymentStatus: "unpaid" } }),
    ]);

    return {
      ...user,
      borrowedCount,
      unpaidFinesCount: finesCount,
    };
  }),

  history: authedQuery
    .input(
      z.object({
        userId: z.number(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(200).default(100),
      }),
    )
    .query(async ({ input, ctx }) => {
      const canViewAnyUser = ctx.user.role === "staff" || ctx.user.role === "admin";
      if (!canViewAnyUser && ctx.user.id !== input.userId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "You can only view your own history." });
      }

      const page = input.page;
      const limit = input.limit;
      const skip = (page - 1) * limit;

      const where = { userId: input.userId, userType: "local" as const };

      const [records, total] = await Promise.all([
        prisma.borrowRecord.findMany({
          where,
          include: { copy: { include: { book: true } } },
          orderBy: { issueDate: "desc" },
          skip,
          take: limit,
        }),
        prisma.borrowRecord.count({ where }),
      ]);

      return {
        records: records.map((record) => ({
          id: record.id,
          status: record.status,
          issueDate: record.issueDate,
          dueDate: record.dueDate,
          returnDate: record.returnDate,
          barcode: record.copy.barcode,
          bookId: record.copy.bookId,
          bookTitle: record.copy.book?.title ?? "Unknown",
          bookAuthor: record.copy.book?.author ?? "Unknown",
        })),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }),
});

import { z } from "zod";
import { createRouter, publicQuery, staffQuery } from "./middleware";
import { prisma } from "./queries/prisma";

export const copiesRouter = createRouter({
  list: publicQuery
    .input(
      z
        .object({
          bookId: z.number().optional(),
          status: z.enum(["available", "borrowed", "reserved", "lost", "damaged"]).optional(),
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
        ...(input?.bookId ? { bookId: input.bookId } : {}),
        ...(input?.status ? { status: input.status } : {}),
      };
      const [copies, total] = await Promise.all([
        prisma.bookCopy.findMany({ where, orderBy: { barcode: "asc" }, skip, take: limit }),
        prisma.bookCopy.count({ where }),
      ]);
      return { copies, total, page, limit, totalPages: Math.ceil(total / limit) };
    }),

  create: staffQuery
    .input(
      z.object({
        bookId: z.number(),
        barcode: z.string().min(1),
        shelfLocation: z.string().optional(),
        status: z.enum(["available", "borrowed", "reserved", "lost", "damaged"]).default("available"),
      }),
    )
    .mutation(async ({ input }) => prisma.bookCopy.create({ data: input })),

  update: staffQuery
    .input(
      z.object({
        id: z.number(),
        barcode: z.string().min(1).optional(),
        shelfLocation: z.string().optional(),
        status: z.enum(["available", "borrowed", "reserved", "lost", "damaged"]).optional(),
      }),
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      return prisma.bookCopy.update({ where: { id }, data });
    }),

  delete: staffQuery.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
    await prisma.bookCopy.delete({ where: { id: input.id } });
    return { success: true };
  }),
});

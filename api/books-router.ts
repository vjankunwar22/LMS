import { z } from "zod";
import { createRouter, publicQuery, staffQuery } from "./middleware";
import { prisma } from "./queries/prisma";
import type { Prisma } from "../generated/prisma/client";

export const booksRouter = createRouter({
  list: publicQuery
    .input(
      z
        .object({
          search: z.string().optional(),
          category: z.string().optional(),
          availability: z.enum(["all", "available", "unavailable"]).optional().default("all"),
          sortBy: z.enum(["title_asc", "title_desc", "newest", "oldest"]).optional().default("title_asc"),
          page: z.number().min(1).default(1),
          limit: z.number().min(1).max(100).default(10),
        })
        .optional(),
    )
    .query(async ({ input }) => {
      const page = input?.page ?? 1;
      const limit = input?.limit ?? 10;
      const skip = (page - 1) * limit;

      const where: Prisma.BookWhereInput = {
        ...(input?.search
          ? {
              OR: [
                { title: { contains: input.search, mode: "insensitive" as const } },
                { author: { contains: input.search, mode: "insensitive" as const } },
                { isbn: { contains: input.search, mode: "insensitive" as const } },
              ],
            }
          : {}),
        ...(input?.category ? { category: input.category } : {}),
        ...(input?.availability === "available"
          ? {
              copies: {
                some: { status: "available" },
              },
            }
          : {}),
        ...(input?.availability === "unavailable"
          ? {
              copies: {
                none: { status: "available" },
              },
            }
          : {}),
      };

      const orderBy =
        input?.sortBy === "title_desc"
          ? { title: "desc" as const }
          : input?.sortBy === "newest"
            ? { createdAt: "desc" as const }
            : input?.sortBy === "oldest"
              ? { createdAt: "asc" as const }
              : { title: "asc" as const };

      const include: Prisma.BookInclude = { copies: true };

      const [bookList, total] = await Promise.all([
        prisma.book.findMany({ where, orderBy, skip, take: limit, include }),
        prisma.book.count({ where }),
      ]);

      const withCopyStats = bookList.map((book) => ({
        ...book,
        copiesCount: book.copies.length,
        availableCopies: book.copies.filter((c) => c.status === "available").length,
      }));

      return {
        books: withCopyStats,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }),

  getById: publicQuery.input(z.object({ id: z.number() })).query(async ({ input }) => {
    const book = await prisma.book.findUnique({ where: { id: input.id }, include: { copies: true } });
    if (!book) return null;
    return {
      ...book,
      copies: book.copies,
      copiesCount: book.copies.length,
      availableCopies: book.copies.filter((c) => c.status === "available").length,
    };
  }),

  categories: publicQuery.query(async () => {
    const result = await prisma.book.findMany({ distinct: ["category"], select: { category: true }, orderBy: { category: "asc" } });
    return result.map((r) => r.category);
  }),

  create: staffQuery
    .input(
      z.object({
        title: z.string().min(1),
        author: z.string().min(1),
        isbn: z.string().min(1),
        publisher: z.string().optional(),
        category: z.string().min(1),
        edition: z.string().optional(),
        description: z.string().optional(),
        coverImage: z.string().optional(),
      }),
    )
    .mutation(async ({ input }) => prisma.book.create({ data: input })),

  update: staffQuery
    .input(
      z.object({
        id: z.number(),
        title: z.string().min(1).optional(),
        author: z.string().min(1).optional(),
        isbn: z.string().min(1).optional(),
        publisher: z.string().optional(),
        category: z.string().min(1).optional(),
        edition: z.string().optional(),
        description: z.string().optional(),
        coverImage: z.string().optional(),
      }),
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      return prisma.book.update({ where: { id }, data });
    }),

  delete: staffQuery.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
    await prisma.bookCopy.deleteMany({ where: { bookId: input.id } });
    await prisma.book.delete({ where: { id: input.id } });
    return { success: true };
  }),
});

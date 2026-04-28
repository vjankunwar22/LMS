import { z } from "zod";
import { createRouter, publicQuery, authedQuery, staffQuery } from "./middleware";
import { prisma } from "./queries/prisma";
import { TRPCError } from "@trpc/server";

const fineTypes = [
  "late_return", "lost_book", "damaged_book", "manual_fine", "library_card_lost",
  "library_misconduct", "admin_penalty", "book_accessory_missing", "other",
] as const;

export const finesRouter = createRouter({
  list: publicQuery
    .input(z.object({ userId: z.number().optional(), userType: z.enum(["local"]).optional(), paymentStatus: z.enum(["paid", "unpaid"]).optional(), fineType: z.enum(fineTypes).optional(), page: z.number().min(1).default(1), limit: z.number().min(1).max(100).default(10) }).optional())
    .query(async ({ input }) => {
      const page = input?.page ?? 1;
      const limit = input?.limit ?? 10;
      const skip = (page - 1) * limit;
      const where = {
        ...(input?.userId ? { userId: input.userId } : {}),
        userType: "local" as const,
        ...(input?.paymentStatus ? { paymentStatus: input.paymentStatus } : {}),
        ...(input?.fineType ? { fineType: input.fineType } : {}),
      };

      const [fineList, total] = await Promise.all([
        prisma.fine.findMany({ where, include: { borrow: { include: { copy: { include: { book: true } } } } }, orderBy: { createdAt: "desc" }, skip, take: limit }),
        prisma.fine.count({ where }),
      ]);

      return {
        fines: fineList.map((fine) => ({ ...fine, bookTitle: fine.borrow?.copy.book?.title ?? "N/A" })),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }),

  myFines: authedQuery
    .input(z.object({ paymentStatus: z.enum(["paid", "unpaid"]).optional(), page: z.number().min(1).default(1), limit: z.number().min(1).max(100).default(10) }).optional())
    .query(async ({ ctx, input }) => {
      const page = input?.page ?? 1;
      const limit = input?.limit ?? 10;
      const skip = (page - 1) * limit;
      const where = {
        userId: ctx.user.id,
        userType: "local" as const,
        ...(input?.paymentStatus ? { paymentStatus: input.paymentStatus } : {}),
      };

      const [fineList, total] = await Promise.all([
        prisma.fine.findMany({ where, include: { borrow: { include: { copy: { include: { book: true } } } } }, orderBy: { createdAt: "desc" }, skip, take: limit }),
        prisma.fine.count({ where }),
      ]);

      return {
        fines: fineList.map((fine) => ({ ...fine, bookTitle: fine.borrow?.copy.book?.title ?? "N/A" })),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }),

  createManual: staffQuery
    .input(z.object({ userId: z.number(), userType: z.enum(["local"]), fineType: z.enum(fineTypes), title: z.string().min(1), description: z.string().optional(), amount: z.string().min(1), reason: z.string().optional(), dueDate: z.string().optional(), remarks: z.string().optional(), paymentStatus: z.enum(["paid", "unpaid"]).default("unpaid") }))
    .mutation(async ({ input, ctx }) => {
      const fine = await prisma.fine.create({
        data: {
          userId: input.userId,
          userType: "local",
          fineType: input.fineType,
          title: input.title,
          description: input.description,
          amount: parseFloat(input.amount),
          reason: input.reason,
          paymentStatus: input.paymentStatus,
          dueDate: input.dueDate ? new Date(input.dueDate) : null,
          remarks: input.remarks,
          createdBy: ctx.user.id,
        },
      });
      return { id: fine.id, ...input };
    }),

  update: staffQuery
    .input(z.object({ id: z.number(), title: z.string().min(1).optional(), description: z.string().optional(), amount: z.string().optional(), paymentStatus: z.enum(["paid", "unpaid"]).optional(), dueDate: z.string().optional(), remarks: z.string().optional() }))
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      const updateData: Record<string, unknown> = { ...data };
      if (data.amount) updateData.amount = parseFloat(data.amount);
      if (data.dueDate) updateData.dueDate = new Date(data.dueDate);
      if (data.paymentStatus === "paid") updateData.paidAt = new Date();
      const fine = await prisma.fine.update({ where: { id }, data: updateData });
      return { id: fine.id };
    }),

  pay: authedQuery.input(z.object({ id: z.number() })).mutation(async ({ ctx, input }) => {
    const fine = await prisma.fine.findUnique({ where: { id: input.id } });
    if (!fine) throw new TRPCError({ code: "NOT_FOUND", message: "Fine not found" });
    if (fine.userId !== ctx.user.id || fine.userType !== "local") throw new TRPCError({ code: "FORBIDDEN", message: "Not your fine" });
    if (fine.paymentStatus === "paid") throw new TRPCError({ code: "BAD_REQUEST", message: "Fine already paid" });
    if (fine.remarks?.includes("PAYMENT_REQUESTED_AT=")) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Payment is already under review" });
    }

    const nowIso = new Date().toISOString();
    const marker = `PAYMENT_REQUESTED_AT=${nowIso};REQUESTED_BY_USER_ID=${ctx.user.id};`;
    const updatedRemarks = fine.remarks ? `${fine.remarks}\n${marker}` : marker;

    await prisma.fine.update({
      where: { id: input.id },
      data: { remarks: updatedRemarks },
    });
    return { success: true, status: "processing" as const };
  }),

  delete: staffQuery.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
    await prisma.fine.delete({ where: { id: input.id } });
    return { success: true };
  }),

  summary: staffQuery.query(async () => {
    const [total, paid, unpaid, grouped] = await Promise.all([
      prisma.fine.aggregate({ _sum: { amount: true } }),
      prisma.fine.aggregate({ where: { paymentStatus: "paid" }, _sum: { amount: true } }),
      prisma.fine.aggregate({ where: { paymentStatus: "unpaid" }, _sum: { amount: true } }),
      prisma.fine.groupBy({ by: ["fineType"], _count: { _all: true }, _sum: { amount: true } }),
    ]);

    return {
      totalFines: Number(total._sum.amount ?? 0),
      totalPaid: Number(paid._sum.amount ?? 0),
      totalUnpaid: Number(unpaid._sum.amount ?? 0),
      byType: grouped.map((g) => ({ fineType: g.fineType, count: g._count._all, total: Number(g._sum.amount ?? 0) })),
    };
  }),
});

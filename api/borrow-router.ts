import { z } from "zod";
import { createRouter, publicQuery, authedQuery, staffQuery, adminQuery } from "./middleware";
import { prisma } from "./queries/prisma";
import { TRPCError } from "@trpc/server";

const LATE_FINE_PER_DAY = 1.0;

async function getSetting(key: string, defaultValue: string): Promise<string> {
  const result = await prisma.setting.findUnique({ where: { key } });
  return result?.value ?? defaultValue;
}

function getMaxBooks(role: string): number {
  switch (role) {
    case "student": return 3;
    case "teacher": return 5;
    case "staff": return 5;
    case "admin": return 10;
    default: return 3;
  }
}

export const borrowRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        userId: z.number().optional(),
        userType: z.enum(["local"]).optional(),
        status: z.enum(["borrowed", "returned", "overdue", "lost", "damaged"]).optional(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
      }).optional(),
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

      const userIds = [...new Set(records.map((r) => r.userId))];
      const users = userIds.length
        ? await prisma.localUser.findMany({
            where: { id: { in: userIds } },
            select: { id: true, name: true, email: true },
          })
        : [];
      const userMap = new Map(users.map((u) => [u.id, u]));

      return {
        records: records.map((record) => ({
          ...record,
          bookTitle: record.copy.book?.title ?? "Unknown",
          bookAuthor: record.copy.book?.author ?? "Unknown",
          barcode: record.copy.barcode,
          borrowerName: userMap.get(record.userId)?.name ?? "Unknown",
          borrowerEmail: userMap.get(record.userId)?.email ?? "",
        })),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }),

  myBorrows: authedQuery
    .input(
      z.object({
        status: z.enum(["borrowed", "returned", "overdue", "lost", "damaged"]).optional(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
      }).optional(),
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
          ...record,
          bookTitle: record.copy.book?.title ?? "Unknown",
          bookAuthor: record.copy.book?.author ?? "Unknown",
          barcode: record.copy.barcode,
        })),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }),

  issue: staffQuery
    .input(
      z.object({ userId: z.number(), userType: z.enum(["local"]), copyId: z.number() }),
    )
    .mutation(async ({ input, ctx }) => {
      const user = await prisma.localUser.findUnique({ where: { id: input.userId } });
      if (!user) throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
      if (user.status !== "active") throw new TRPCError({ code: "FORBIDDEN", message: "User account is inactive" });

      const maxBooks = getMaxBooks(user.role);
      const activeBorrows = await prisma.borrowRecord.count({ where: { userId: input.userId, userType: "local", status: "borrowed" } });
      if (activeBorrows >= maxBooks) {
        throw new TRPCError({ code: "FORBIDDEN", message: `User has reached the maximum limit of ${maxBooks} books` });
      }

      const unpaid = await prisma.fine.aggregate({
        where: { userId: input.userId, userType: "local", paymentStatus: "unpaid" },
        _sum: { amount: true },
      });
      const fineLimit = parseFloat(await getSetting("fine_limit", "50"));
      const totalUnpaid = Number(unpaid._sum.amount ?? 0);
      if (totalUnpaid >= fineLimit) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: `Unpaid fines ($${totalUnpaid.toFixed(2)}) exceed limit. Please pay fines before borrowing.`,
        });
      }

      const copy = await prisma.bookCopy.findUnique({ where: { id: input.copyId } });
      if (!copy) throw new TRPCError({ code: "NOT_FOUND", message: "Book copy not found" });
      if (copy.status !== "available") throw new TRPCError({ code: "FORBIDDEN", message: `Book copy is ${copy.status}` });
      const book = await prisma.book.findUnique({ where: { id: copy.bookId } });

      const borrowPeriod = parseInt(await getSetting("borrow_period_days", "14"), 10);
      const now = new Date();
      const dueDate = new Date(now.getTime() + borrowPeriod * 24 * 60 * 60 * 1000);

      const record = await prisma.borrowRecord.create({
        data: {
          userId: input.userId,
          userType: "local",
          copyId: input.copyId,
          issueDate: now,
          dueDate,
          status: "borrowed",
          createdBy: ctx.user.id,
        },
      });

      await prisma.bookCopy.update({ where: { id: input.copyId }, data: { status: "borrowed" } });

      await prisma.notification.create({
        data: {
          userId: input.userId,
          userType: "local",
          title: "Book Issued",
          message: `You borrowed "${book?.title ?? "a book"}". Due on ${dueDate.toLocaleDateString()}.`,
          type: "general",
          isRead: "unread",
        },
      });

      return { id: record.id, userId: input.userId, copyId: input.copyId, dueDate, status: "borrowed" };
    }),

  return: staffQuery
    .input(z.object({ borrowId: z.number(), condition: z.enum(["good", "damaged", "lost"]).default("good") }))
    .mutation(async ({ input }) => {
      const record = await prisma.borrowRecord.findUnique({
        where: { id: input.borrowId },
        include: { copy: { include: { book: true } } },
      });
      if (!record) throw new TRPCError({ code: "NOT_FOUND", message: "Borrow record not found" });
      if (record.status === "returned") throw new TRPCError({ code: "BAD_REQUEST", message: "Book already returned" });

      const now = new Date();
      let newStatus: "returned" | "lost" | "damaged" = "returned";
      let fineAmount = 0;

      if (input.condition === "lost") {
        newStatus = "lost";
        fineAmount = 50;
      } else if (input.condition === "damaged") {
        newStatus = "damaged";
        fineAmount = 25;
      } else if (record.dueDate < now) {
        const daysLate = Math.ceil((now.getTime() - record.dueDate.getTime()) / (1000 * 60 * 60 * 24));
        fineAmount = daysLate * LATE_FINE_PER_DAY;
      }

      await prisma.borrowRecord.update({ where: { id: input.borrowId }, data: { status: newStatus, returnDate: now } });
      const copyStatus = input.condition === "lost" ? "lost" : input.condition === "damaged" ? "damaged" : "available";
      await prisma.bookCopy.update({ where: { id: record.copyId }, data: { status: copyStatus } });

      // If a copy becomes available, notify the earliest active reserver for this book.
      if (copyStatus === "available") {
        const nextReservation = await prisma.reservation.findFirst({
          where: {
            bookId: record.copy.bookId,
            status: "active",
            userType: "local",
          },
          orderBy: { reservationDate: "asc" },
        });

        if (nextReservation) {
          await prisma.notification.create({
            data: {
              userId: nextReservation.userId,
              userType: "local",
              title: "Reserved Book Available",
              message: `"${record.copy.book?.title ?? "Your reserved book"}" is now available for pickup.`,
              type: "reservation_available",
              isRead: "unread",
            },
          });
        }
      }

      let fineId: number | null = null;
      if (fineAmount > 0) {
        const fineType = input.condition === "lost" ? "lost_book" : input.condition === "damaged" ? "damaged_book" : "late_return";
        const fineTitle =
          input.condition === "lost"
            ? "Lost Book Fine"
            : input.condition === "damaged"
              ? "Damaged Book Fine"
              : `Late Return Fine ($${fineAmount.toFixed(2)})`;

        const fine = await prisma.fine.create({
          data: {
            userId: record.userId,
            userType: "local",
            borrowId: record.id,
            fineType,
            title: fineTitle,
            description: `Automatic fine for ${input.condition || "late return"}`,
            amount: fineAmount,
            reason: fineType.toUpperCase(),
            paymentStatus: "unpaid",
            dueDate: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
          },
        });
        fineId = fine.id;
      }

      await prisma.notification.create({
        data: {
          userId: record.userId,
          userType: "local",
          title: "Book Returned",
          message:
            fineAmount > 0
              ? `You returned "${record.copy.book?.title ?? "a book"}". A fine of $${fineAmount.toFixed(2)} was applied.`
              : `You returned "${record.copy.book?.title ?? "a book"}" successfully.`,
          type: fineAmount > 0 ? "fine_created" : "general",
          isRead: "unread",
        },
      });

      return { success: true, borrowId: input.borrowId, status: newStatus, fineAmount, fineId };
    }),

  updateStatus: adminQuery
    .input(
      z.object({
        borrowId: z.number(),
        status: z.enum(["borrowed", "returned", "overdue", "lost", "damaged"]),
      }),
    )
    .mutation(async ({ input }) => {
      const record = await prisma.borrowRecord.findUnique({ where: { id: input.borrowId } });
      if (!record) throw new TRPCError({ code: "NOT_FOUND", message: "Borrow record not found" });

      const updateData: {
        status: "borrowed" | "returned" | "overdue" | "lost" | "damaged";
        returnDate?: Date | null;
      } = { status: input.status };

      if (input.status === "returned") {
        updateData.returnDate = new Date();
      } else if (record.returnDate) {
        updateData.returnDate = null;
      }

      await prisma.borrowRecord.update({
        where: { id: input.borrowId },
        data: updateData,
      });

      const copyStatus =
        input.status === "returned"
          ? "available"
          : input.status === "lost"
            ? "lost"
            : input.status === "damaged"
              ? "damaged"
              : "borrowed";

      await prisma.bookCopy.update({
        where: { id: record.copyId },
        data: { status: copyStatus },
      });

      return { success: true };
    }),
});

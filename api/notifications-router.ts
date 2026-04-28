import { z } from "zod";
import { createRouter, authedQuery } from "./middleware";
import { prisma } from "./queries/prisma";

export const notificationsRouter = createRouter({
  list: authedQuery
    .input(
      z
        .object({
          isRead: z.enum(["read", "unread"]).optional(),
          page: z.number().min(1).default(1),
          limit: z.number().min(1).max(50).default(10),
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
        ...(input?.isRead ? { isRead: input.isRead } : {}),
      };

      const [notifList, total, unreadCount] = await Promise.all([
        prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: limit }),
        prisma.notification.count({ where }),
        prisma.notification.count({ where: { userId: ctx.user.id, userType: "local", isRead: "unread" } }),
      ]);

      return {
        notifications: notifList,
        total,
        unreadCount,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }),

  markRead: authedQuery.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
    await prisma.notification.update({ where: { id: input.id }, data: { isRead: "read" } });
    return { success: true };
  }),

  markAllRead: authedQuery.mutation(async ({ ctx }) => {
    await prisma.notification.updateMany({ where: { userId: ctx.user.id, userType: "local" }, data: { isRead: "read" } });
    return { success: true };
  }),
});

import { z } from "zod";
import { createRouter, publicQuery, staffQuery } from "./middleware";
import { prisma } from "./queries/prisma";

export const settingsRouter = createRouter({
  list: publicQuery.query(async () => prisma.setting.findMany({ orderBy: { key: "asc" } })),

  get: publicQuery.input(z.object({ key: z.string() })).query(async ({ input }) => {
    return prisma.setting.findUnique({ where: { key: input.key } });
  }),

  update: staffQuery
    .input(
      z.object({
        key: z.string(),
        value: z.string(),
      }),
    )
    .mutation(async ({ input }) => {
      await prisma.setting.update({ where: { key: input.key }, data: { value: input.value } });
      return { success: true };
    }),

  updateBulk: staffQuery
    .input(
      z.array(
        z.object({
          key: z.string(),
          value: z.string(),
        }),
      ),
    )
    .mutation(async ({ input }) => {
      await prisma.$transaction(
        input.map((item) => prisma.setting.update({ where: { key: item.key }, data: { value: item.value } })),
      );
      return { success: true };
    }),
});

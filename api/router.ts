import { authRouter } from "./auth-router";
import { localAuthRouter } from "./local-auth-router";
import { booksRouter } from "./books-router";
import { copiesRouter } from "./copies-router";
import { borrowRouter } from "./borrow-router";
import { reservationsRouter } from "./reservations-router";
import { finesRouter } from "./fines-router";
import { notificationsRouter } from "./notifications-router";
import { reportsRouter } from "./reports-router";
import { settingsRouter } from "./settings-router";
import { usersRouter } from "./users-router";
import { createRouter, publicQuery } from "./middleware";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  localAuth: localAuthRouter,
  books: booksRouter,
  copies: copiesRouter,
  borrow: borrowRouter,
  reservations: reservationsRouter,
  fines: finesRouter,
  notifications: notificationsRouter,
  reports: reportsRouter,
  settings: settingsRouter,
  users: usersRouter,
});

export type AppRouter = typeof appRouter;

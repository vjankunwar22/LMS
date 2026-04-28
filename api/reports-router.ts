import { createRouter, staffQuery } from "./middleware";
import { prisma } from "./queries/prisma";

export const reportsRouter = createRouter({
  dashboard: staffQuery.query(async () => {
    const [
      totalBooks,
      totalCopies,
      availableBooks,
      borrowedBooks,
      overdueBooks,
      activeReservations,
      totalFines,
      unpaidFines,
      paidFines,
      totalUsers,
    ] = await Promise.all([
      prisma.book.count(),
      prisma.bookCopy.count(),
      prisma.bookCopy.count({ where: { status: "available" } }),
      prisma.bookCopy.count({ where: { status: "borrowed" } }),
      prisma.borrowRecord.count({ where: { status: "overdue" } }),
      prisma.reservation.count({ where: { status: "active" } }),
      prisma.fine.aggregate({ _sum: { amount: true } }),
      prisma.fine.aggregate({ where: { paymentStatus: "unpaid" }, _sum: { amount: true } }),
      prisma.fine.aggregate({ where: { paymentStatus: "paid" }, _sum: { amount: true } }),
      prisma.localUser.count(),
    ]);

    const groupedBorrows = await prisma.borrowRecord.groupBy({ by: ["copyId"], _count: { _all: true }, orderBy: { _count: { copyId: "desc" } }, take: 5 });
    const mostBorrowed = await Promise.all(
      groupedBorrows.map(async (item) => {
        const copy = await prisma.bookCopy.findUnique({ where: { id: item.copyId }, include: { book: true } });
        return { bookId: copy?.bookId, title: copy?.book?.title ?? "Unknown", borrowCount: item._count._all };
      }),
    );

    const recentBorrows = await prisma.borrowRecord.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { copy: { include: { book: true } } },
    });

    const recentActivity = await Promise.all(
      recentBorrows.map(async (record) => {
        const user = await prisma.localUser.findUnique({ where: { id: record.userId } });
        return {
          id: record.id,
          userName: user?.name ?? "Unknown",
          bookTitle: record.copy.book?.title ?? "Unknown",
          action: record.status,
          date: record.createdAt,
        };
      }),
    );

    return {
      stats: {
        totalBooks,
        totalCopies,
        availableBooks,
        borrowedBooks,
        overdueBooks,
        activeReservations,
        totalFines: Number(totalFines._sum.amount ?? 0),
        unpaidFines: Number(unpaidFines._sum.amount ?? 0),
        paidFines: Number(paidFines._sum.amount ?? 0),
        totalUsers,
      },
      mostBorrowed,
      recentActivity,
    };
  }),

  borrowTrends: staffQuery.query(async () => {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const rows = await prisma.borrowRecord.findMany({ where: { issueDate: { gte: sixMonthsAgo } }, select: { issueDate: true } });
    const map = new Map<string, number>();
    for (const row of rows) {
      const m = `${row.issueDate.getFullYear()}-${String(row.issueDate.getMonth() + 1).padStart(2, "0")}`;
      map.set(m, (map.get(m) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([month, count]) => ({ month, count }));
  }),

  categoryDistribution: staffQuery.query(async () => {
    const groups = await prisma.book.groupBy({ by: ["category"], _count: { _all: true }, orderBy: { _count: { category: "desc" } } });
    return groups.map((g) => ({ category: g.category, count: g._count._all }));
  }),
});

import "dotenv/config";
import { hashSync } from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const rawUrl = process.env.DATABASE_URL;
if (typeof rawUrl !== "string" || rawUrl.trim() === "") {
  throw new Error("DATABASE_URL must be a non-empty string");
}
const parsed = new URL(rawUrl);
if (!parsed.password) {
  throw new Error("DATABASE_URL must include a password (postgresql://user:password@host:port/db)");
}
const adapter = new PrismaPg({ connectionString: rawUrl });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database...");

  await prisma.notification.deleteMany({});
  await prisma.fine.deleteMany({});
  await prisma.reservation.deleteMany({});
  await prisma.borrowRecord.deleteMany({});
  await prisma.bookCopy.deleteMany({});
  await prisma.book.deleteMany({});
  await prisma.setting.deleteMany({});
  await prisma.localUser.deleteMany({});

  const passwordHash = hashSync("password123", 10);

  const users = await prisma.$transaction([
    prisma.localUser.create({ data: { name: "Alice Student", email: "student@library.edu", passwordHash, role: "student", status: "active" } }),
    prisma.localUser.create({ data: { name: "Bob Teacher", email: "teacher@library.edu", passwordHash, role: "teacher", status: "active" } }),
    prisma.localUser.create({ data: { name: "Carol Staff", email: "staff@library.edu", passwordHash, role: "staff", status: "active" } }),
    prisma.localUser.create({ data: { name: "David Admin", email: "admin@library.edu", passwordHash, role: "admin", status: "active" } }),
  ]);

  const books = await prisma.$transaction([
    prisma.book.create({ data: { title: "Clean Code", author: "Robert C. Martin", isbn: "9780132350884", publisher: "Prentice Hall", category: "Programming", edition: "1st", description: "A handbook of agile software craftsmanship." } }),
    prisma.book.create({ data: { title: "Design Patterns", author: "Erich Gamma", isbn: "9780201633610", publisher: "Addison-Wesley", category: "Software Engineering", edition: "1st", description: "Elements of reusable object-oriented software." } }),
    prisma.book.create({ data: { title: "The Pragmatic Programmer", author: "Andrew Hunt", isbn: "9780135957059", publisher: "Addison-Wesley", category: "Programming", edition: "20th Anniversary", description: "Journey to mastery." } }),
    prisma.book.create({ data: { title: "Introduction to Algorithms", author: "Thomas H. Cormen", isbn: "9780262046305", publisher: "MIT Press", category: "Computer Science", edition: "4th", description: "Comprehensive algorithms textbook." } }),
  ]);

  const copiesPayload = books.flatMap((b, idx) =>
    Array.from({ length: 3 }).map((_, i) => ({
      bookId: b.id,
      barcode: `BC-${idx + 1}-${i + 1}`,
      shelfLocation: `A-${idx + 1}-${i + 1}`,
      status: "available" as const,
    })),
  );
  await prisma.bookCopy.createMany({ data: copiesPayload });

  const firstBookCopies = await prisma.bookCopy.findMany({ where: { bookId: books[0].id }, orderBy: { id: "asc" } });

  const now = new Date();
  const dueSoon = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const overdueDate = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);

  const borrow1 = await prisma.borrowRecord.create({
    data: {
      userId: users[0].id,
      userType: "local",
      copyId: firstBookCopies[0].id,
      issueDate: now,
      dueDate: dueSoon,
      status: "borrowed",
      createdBy: users[2].id,
    },
  });

  await prisma.borrowRecord.create({
    data: {
      userId: users[1].id,
      userType: "local",
      copyId: firstBookCopies[1].id,
      issueDate: new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000),
      dueDate: overdueDate,
      status: "overdue",
      createdBy: users[2].id,
    },
  });

  await prisma.bookCopy.updateMany({
    where: { id: { in: [firstBookCopies[0].id, firstBookCopies[1].id] } },
    data: { status: "borrowed" },
  });

  await prisma.reservation.create({
    data: {
      userId: users[0].id,
      userType: "local",
      bookId: books[1].id,
      reservationDate: now,
      expiryDate: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
      status: "active",
    },
  });

  await prisma.fine.create({
    data: {
      userId: users[1].id,
      userType: "local",
      borrowId: borrow1.id,
      fineType: "manual_fine",
      title: "Library Policy Violation",
      description: "Manual fine for policy breach",
      amount: 10.0,
      paymentStatus: "unpaid",
      dueDate: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
      createdBy: users[3].id,
    },
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: users[0].id,
        userType: "local",
        title: "Book due soon",
        message: "Your borrowed book is due in 7 days.",
        type: "due_reminder",
        isRead: "unread",
      },
      {
        userId: users[1].id,
        userType: "local",
        title: "Overdue notice",
        message: "One of your borrowed books is overdue.",
        type: "overdue",
        isRead: "unread",
      },
    ],
  });

  await prisma.setting.createMany({
    data: [
      { key: "borrow_period_days", value: "14", label: "Borrow Period (Days)", description: "Default lending period in days" },
      { key: "fine_limit", value: "50", label: "Fine Limit", description: "Max unpaid fine before borrowing is blocked" },
      { key: "max_books_student", value: "3", label: "Student Borrow Limit", description: "Maximum books for students" },
      { key: "max_books_teacher", value: "5", label: "Teacher Borrow Limit", description: "Maximum books for teachers" },
      { key: "max_books_staff", value: "5", label: "Staff Borrow Limit", description: "Maximum books for staff" },
      { key: "max_books_admin", value: "10", label: "Admin Borrow Limit", description: "Maximum books for admins" },
    ],
  });

  console.log("Seeding complete.");
  console.log("Demo users: student@library.edu, teacher@library.edu, staff@library.edu, admin@library.edu (password: password123)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

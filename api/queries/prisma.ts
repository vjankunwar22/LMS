import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";

function getDatabaseConfig() {
  const url = process.env.DATABASE_URL;
  if (typeof url !== "string" || url.trim() === "") {
    throw new Error("DATABASE_URL must be a non-empty string");
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("DATABASE_URL is not a valid URL");
  }

  const password = decodeURIComponent(parsed.password || "");
  if (!password) {
    throw new Error("DATABASE_URL must include a password (postgresql://user:password@host:port/db)");
  }

  const username = decodeURIComponent(parsed.username || "");
  const host = parsed.hostname;
  const port = parsed.port ? Number(parsed.port) : 5432;
  const database = parsed.pathname.replace(/^\//, "") || "postgres";

  return {
    connectionString: url,
    user: username,
    password,
    host,
    port,
    database,
    ssl: parsed.searchParams.get("sslmode") === "require" ? { rejectUnauthorized: false } : undefined,
  };
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const cfg = getDatabaseConfig();

const adapter = new PrismaPg({
  connectionString: cfg.connectionString,
  user: cfg.user,
  password: cfg.password,
  host: cfg.host,
  port: cfg.port,
  database: cfg.database,
  ssl: cfg.ssl,
});

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

// Standard Next.js-safe Prisma singleton: avoids exhausting DB connections
// from hot-reloaded module instances in dev.
//
// Prisma 7 requires an explicit driver adapter at runtime (no more implicit
// connection from schema.prisma's datasource url).
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

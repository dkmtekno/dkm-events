import { PrismaClient } from "@/lib/generated/prisma";

const globalForPrisma = globalThis;

const prisma =
  globalForPrisma.prisma && globalForPrisma.prisma.event
    ? globalForPrisma.prisma
    : new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;

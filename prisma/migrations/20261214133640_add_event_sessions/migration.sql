-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "jumlahSesi" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "sesi" INTEGER;

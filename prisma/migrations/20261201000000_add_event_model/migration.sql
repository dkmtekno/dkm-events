-- CreateTable
CREATE TABLE IF NOT EXISTS "Event" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "tanggal" TEXT NOT NULL,
    "tema" TEXT NOT NULL,
    "kuota" INTEGER NOT NULL DEFAULT 100,
    "gambar" TEXT NOT NULL DEFAULT '/ilustrasi_bukber.png',
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- DropIndex: NIM is no longer globally unique, it is unique per event
DROP INDEX IF EXISTS "User_nim_key";

-- AlterTable
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "eventId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "User_nim_eventId_key" ON "User"("nim", "eventId");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'User_eventId_fkey'
    ) THEN
        ALTER TABLE "User"
            ADD CONSTRAINT "User_eventId_fkey"
            FOREIGN KEY ("eventId") REFERENCES "Event"("id")
            ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

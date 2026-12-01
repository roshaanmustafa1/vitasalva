-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "contactFirstName" TEXT,
ADD COLUMN     "contactLastName" TEXT,
ADD COLUMN     "contactSalutation" TEXT,
ADD COLUMN     "locale" TEXT NOT NULL DEFAULT 'de',
ADD COLUMN     "paypalOrderId" TEXT,
ADD COLUMN     "reference" TEXT;
-- CreateIndex
CREATE UNIQUE INDEX "Booking_reference_key" ON "Booking"("reference");

-- AlterTable
ALTER TABLE "Course" ADD COLUMN     "sortOrder" INTEGER NOT NULL DEFAULT 0;

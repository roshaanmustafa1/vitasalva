-- AlterTable
ALTER TABLE "Course" ADD COLUMN     "blurbDe" TEXT,
ADD COLUMN     "blurbEn" TEXT,
ADD COLUMN     "titleDe" TEXT,
ADD COLUMN     "titleEn" TEXT;
-- AlterTable
ALTER TABLE "DiscountCode" ADD COLUMN     "deletedAt" TIMESTAMP(3);
-- AlterTable
ALTER TABLE "Enquiry" ADD COLUMN     "deletedAt" TIMESTAMP(3);

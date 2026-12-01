-- CreateEnum
CREATE TYPE "InsurerType" AS ENUM ('BG', 'BGW', 'BGN', 'UNFALLKASSE', 'OTHER');
-- CreateEnum
CREATE TYPE "EnquiryKind" AS ENUM ('INHOUSE', 'VOUCHER');
-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "insurerMemberNumber" TEXT,
ADD COLUMN     "insurerType" "InsurerType";
-- CreateTable
CREATE TABLE "Enquiry" (
    "id" TEXT NOT NULL,
    "kind" "EnquiryKind" NOT NULL,
    "organisation" TEXT NOT NULL,
    "institutionType" TEXT,
    "insurerType" "InsurerType",
    "contactName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "participants" INTEGER,
    "courseSlug" TEXT,
    "location" TEXT,
    "preferredDate" TEXT,
    "message" TEXT NOT NULL,
    "locale" TEXT NOT NULL DEFAULT 'de',
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Enquiry_pkey" PRIMARY KEY ("id")
);

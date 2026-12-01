-- AlterTable
ALTER TABLE "Certificate" ADD COLUMN     "holderDateOfBirth" TIMESTAMP(3),
ADD COLUMN     "holderFirstName" TEXT,
ADD COLUMN     "holderLastName" TEXT;

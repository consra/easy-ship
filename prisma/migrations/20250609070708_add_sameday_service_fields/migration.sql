/*
  Warnings:

  - You are about to drop the column `order` on the `SamedayService` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "SamedayService" DROP COLUMN "order",
ADD COLUMN     "defaultServices" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "deliveryType" JSONB,
ADD COLUMN     "serviceOptionalTaxes" JSONB;

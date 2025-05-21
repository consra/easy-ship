/*
  Warnings:

  - A unique constraint covering the columns `[code,shop]` on the table `SamedayService` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `code` to the `SamedayService` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "SamedayService_samedayId_shop_key";

-- AlterTable
ALTER TABLE "SamedayService" ADD COLUMN     "code" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "SamedayService_code_shop_key" ON "SamedayService"("code", "shop");

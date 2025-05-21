/*
  Warnings:

  - You are about to drop the `awbs` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterTable
ALTER TABLE "SamedayService" ADD COLUMN     "order" INTEGER NOT NULL DEFAULT 0;

-- DropTable
DROP TABLE "awbs";

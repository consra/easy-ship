/*
  Warnings:

  - You are about to drop the `awbs` table. If the table is not empty, all the data it contains will be lost.
  - Made the column `awbNumber` on table `OrderAwb` required. This step will fail if there are existing NULL values in that column.
  - Made the column `awbPdf` on table `OrderAwb` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "OrderAwb" ALTER COLUMN "isFulfilled" DROP DEFAULT,
ALTER COLUMN "awbNumber" SET NOT NULL,
ALTER COLUMN "awbPdf" SET NOT NULL;

-- DropTable
DROP TABLE "awbs";

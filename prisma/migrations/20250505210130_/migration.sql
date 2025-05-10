/*
  Warnings:

  - A unique constraint covering the columns `[shop]` on the table `OrderAwb` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "OrderAwb_shop_key" ON "OrderAwb"("shop");

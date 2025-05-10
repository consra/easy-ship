-- CreateTable
CREATE TABLE "OrderAwb" (
    "id" SERIAL NOT NULL,
    "orderId" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "totalPrice" TEXT NOT NULL,
    "totalWeight" TEXT NOT NULL,
    "customerName" TEXT NOT NULL,
    "customerAddress" TEXT NOT NULL,
    -- "samedayLocationDelivery" TEXT NOT NULL,
    "isFulfilled" BOOLEAN NOT NULL DEFAULT false,
    "financialStatus" TEXT NOT NULL,
    "awbNumber" TEXT,
    "awbPdf" TEXT,
    "currency" TEXT NOT NULL,
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "OrderAwb_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SamedayService" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "samedayId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "priceFree" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "productId" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SamedayService_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OrderAwb_shop_idx" ON "OrderAwb"("shop");

-- CreateIndex
CREATE INDEX "OrderAwb_awbNumber_idx" ON "OrderAwb"("awbNumber");

-- CreateIndex
CREATE UNIQUE INDEX "OrderAwb_shop_orderId_key" ON "OrderAwb"("shop", "orderId");

-- CreateIndex
CREATE INDEX "SamedayService_shop_enabled_idx" ON "SamedayService"("shop", "enabled");

-- CreateIndex
CREATE UNIQUE INDEX "SamedayService_samedayId_shop_key" ON "SamedayService"("samedayId", "shop");

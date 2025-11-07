-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "scope" TEXT,
    "expires" TIMESTAMP(6),
    "accessToken" TEXT NOT NULL,
    "userId" BIGINT,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT,
    "accountOwner" BOOLEAN NOT NULL DEFAULT false,
    "locale" TEXT,
    "collaborator" BOOLEAN DEFAULT false,
    "emailVerified" BOOLEAN DEFAULT false,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SamedaySettings" (
    "shop" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "token" TEXT,
    "expires" TIMESTAMP(6),
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "SamedaySettings_pkey" PRIMARY KEY ("shop")
);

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
    "isFulfilled" BOOLEAN NOT NULL,
    "financialStatus" TEXT NOT NULL,
    "awbNumber" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "awbPdf" TEXT NOT NULL,
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "OrderAwb_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SamedayService" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "samedayId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "priceFree" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "productId" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deliveryType" JSONB,
    "defaultServices" BOOLEAN NOT NULL DEFAULT false,
    "serviceOptionalTaxes" JSONB,

    CONSTRAINT "SamedayService_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Session_shop_state_idx" ON "Session"("shop", "state");

-- CreateIndex
CREATE UNIQUE INDEX "SamedaySettings_shop_key" ON "SamedaySettings"("shop");

-- CreateIndex
CREATE INDEX "OrderAwb_shop_idx" ON "OrderAwb"("shop");

-- CreateIndex
CREATE INDEX "OrderAwb_awbNumber_idx" ON "OrderAwb"("awbNumber");

-- CreateIndex
CREATE UNIQUE INDEX "OrderAwb_shop_orderId_key" ON "OrderAwb"("shop", "orderId");

-- CreateIndex
CREATE INDEX "SamedayService_shop_enabled_idx" ON "SamedayService"("shop", "enabled");

-- CreateIndex
CREATE UNIQUE INDEX "SamedayService_code_shop_key" ON "SamedayService"("code", "shop");

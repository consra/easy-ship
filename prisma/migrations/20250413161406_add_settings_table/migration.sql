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

-- CreateIndex
CREATE UNIQUE INDEX "SamedaySettings_shop_key" ON "SamedaySettings"("shop");

-- CreateIndex
CREATE INDEX "Session_shop_state_idx" ON "Session"("shop", "state");

CREATE TABLE awbs (
  "id" SERIAL PRIMARY KEY,
  "shopify_order_id" BIGINT,
  "awb_number" TEXT UNIQUE,
  "recipient" TEXT,
  "service" TEXT,
  "status" TEXT,
  "status_date" TIMESTAMP,
  "delivered" BOOLEAN DEFAULT FALSE,
  "canceled" BOOLEAN DEFAULT FALSE,
  "cash_on_delivery" NUMERIC,
  "tracking_url" TEXT,
  "created_at" TIMESTAMP DEFAULT NOW()
);
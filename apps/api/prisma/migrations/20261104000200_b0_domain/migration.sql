-- B0 is additive. Keep DevelopmentMarker and the initial migration unchanged.
BEGIN;

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('client', 'producer', 'admin');

-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('pending', 'approved', 'rejected', 'suspended');

-- CreateEnum
CREATE TYPE "UnitKind" AS ENUM ('weight', 'count');

-- CreateEnum
CREATE TYPE "MediaPurpose" AS ENUM ('product', 'profile');

-- CreateEnum
CREATE TYPE "MediaState" AS ENUM ('pending', 'ready', 'failed');

-- CreateEnum
CREATE TYPE "ModerationAction" AS ENUM ('approve', 'reject', 'suspend', 'reactivate', 'hide', 'unhide');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(120) NOT NULL,
    "emailCanonical" VARCHAR(254) NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "failedLoginCount" INTEGER NOT NULL DEFAULT 0,
    "failureWindowStartedAt" TIMESTAMPTZ(3),
    "lockedUntil" TIMESTAMPTZ(3),
    "credentialVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProducerProfile" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "businessName" VARCHAR(160) NOT NULL,
    "description" VARCHAR(3000) NOT NULL DEFAULT '',
    "location" VARCHAR(200) NOT NULL,
    "publicContact" VARCHAR(200),
    "photoAssetId" UUID,
    "approvalStatus" "ApprovalStatus" NOT NULL DEFAULT 'pending',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProducerProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "code" VARCHAR(40) NOT NULL,
    "label" VARCHAR(80) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "Unit" (
    "code" VARCHAR(40) NOT NULL,
    "label" VARCHAR(80) NOT NULL,
    "kind" "UnitKind" NOT NULL,
    "quantityScale" SMALLINT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Unit_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "producerId" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "description" VARCHAR(5000) NOT NULL,
    "price" DECIMAL(12,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'DOP',
    "stock" DECIMAL(14,3) NOT NULL,
    "categoryCode" VARCHAR(40) NOT NULL,
    "unitCode" VARCHAR(40) NOT NULL,
    "quantityScale" SMALLINT NOT NULL,
    "hiddenAt" TIMESTAMPTZ(3),
    "hiddenReason" VARCHAR(1000),
    "deletedAt" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MediaAsset" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ownerUserId" UUID NOT NULL,
    "purpose" "MediaPurpose" NOT NULL,
    "state" "MediaState" NOT NULL DEFAULT 'pending',
    "storageKey" TEXT NOT NULL,
    "mime" VARCHAR(80) NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3),

    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductImage" (
    "productId" UUID NOT NULL,
    "mediaAssetId" UUID NOT NULL,
    "position" SMALLINT NOT NULL,

    CONSTRAINT "ProductImage_pkey" PRIMARY KEY ("productId","mediaAssetId")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "tokenHash" CHAR(64) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUserActivityAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "absoluteExpiresAt" TIMESTAMPTZ(3) NOT NULL,
    "revokedAt" TIMESTAMPTZ(3),
    "credentialVersion" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PasswordReset" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "tokenHash" CHAR(64) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "usedAt" TIMESTAMPTZ(3),
    "revokedAt" TIMESTAMPTZ(3),

    CONSTRAINT "PasswordReset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModerationEvent" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "adminUserId" UUID NOT NULL,
    "producerId" UUID,
    "productId" UUID,
    "action" "ModerationAction" NOT NULL,
    "beforeState" VARCHAR(40) NOT NULL,
    "afterState" VARCHAR(40) NOT NULL,
    "reason" VARCHAR(1000),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ModerationEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_emailCanonical_key" ON "User"("emailCanonical");

-- CreateIndex
CREATE UNIQUE INDEX "ProducerProfile_userId_key" ON "ProducerProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ProducerProfile_photoAssetId_key" ON "ProducerProfile"("photoAssetId");

-- CreateIndex
CREATE INDEX "ProducerProfile_approvalStatus_businessName_id_idx" ON "ProducerProfile"("approvalStatus", "businessName", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Unit_code_quantityScale_key" ON "Unit"("code", "quantityScale");

-- CreateIndex
CREATE INDEX "Product_producerId_deletedAt_hiddenAt_createdAt_id_idx" ON "Product"("producerId", "deletedAt", "hiddenAt", "createdAt", "id");

-- CreateIndex
CREATE UNIQUE INDEX "MediaAsset_storageKey_key" ON "MediaAsset"("storageKey");

-- CreateIndex
CREATE INDEX "MediaAsset_ownerUserId_state_idx" ON "MediaAsset"("ownerUserId", "state");

-- CreateIndex
CREATE UNIQUE INDEX "ProductImage_mediaAssetId_key" ON "ProductImage"("mediaAssetId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductImage_productId_position_key" ON "ProductImage"("productId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_revokedAt_idx" ON "Session"("userId", "revokedAt");

-- CreateIndex
CREATE INDEX "Session_absoluteExpiresAt_idx" ON "Session"("absoluteExpiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "PasswordReset_tokenHash_key" ON "PasswordReset"("tokenHash");

-- CreateIndex
CREATE INDEX "PasswordReset_userId_expiresAt_idx" ON "PasswordReset"("userId", "expiresAt");

-- CreateIndex
CREATE INDEX "ModerationEvent_producerId_createdAt_idx" ON "ModerationEvent"("producerId", "createdAt");

-- CreateIndex
CREATE INDEX "ModerationEvent_productId_createdAt_idx" ON "ModerationEvent"("productId", "createdAt");

-- AddForeignKey
ALTER TABLE "ProducerProfile" ADD CONSTRAINT "ProducerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProducerProfile" ADD CONSTRAINT "ProducerProfile_photoAssetId_fkey" FOREIGN KEY ("photoAssetId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_producerId_fkey" FOREIGN KEY ("producerId") REFERENCES "ProducerProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryCode_fkey" FOREIGN KEY ("categoryCode") REFERENCES "Category"("code") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_unitCode_quantityScale_fkey" FOREIGN KEY ("unitCode", "quantityScale") REFERENCES "Unit"("code", "quantityScale") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductImage" ADD CONSTRAINT "ProductImage_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductImage" ADD CONSTRAINT "ProductImage_mediaAssetId_fkey" FOREIGN KEY ("mediaAssetId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PasswordReset" ADD CONSTRAINT "PasswordReset_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationEvent" ADD CONSTRAINT "ModerationEvent_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationEvent" ADD CONSTRAINT "ModerationEvent_producerId_fkey" FOREIGN KEY ("producerId") REFERENCES "ProducerProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationEvent" ADD CONSTRAINT "ModerationEvent_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Custom constraints: Prisma schema does not express these CHECKs. Preserve in future migrations.
ALTER TABLE "User" ADD CONSTRAINT "User_fields_check" CHECK (
  char_length(btrim("name")) > 0 AND char_length("passwordHash") > 0
  AND "emailCanonical" = lower(btrim("emailCanonical")) AND char_length("emailCanonical") > 0
  AND "failedLoginCount" >= 0 AND "credentialVersion" >= 1
);
ALTER TABLE "ProducerProfile" ADD CONSTRAINT "ProducerProfile_fields_check" CHECK (
  char_length(btrim("businessName")) > 0 AND char_length(btrim("location")) > 0 AND "version" >= 1
);
ALTER TABLE "Category" ADD CONSTRAINT "Category_fields_check" CHECK (
  "code" ~ '^[a-z][a-z0-9-]*$' AND char_length(btrim("label")) > 0
);
ALTER TABLE "Unit" ADD CONSTRAINT "Unit_fields_check" CHECK (
  "code" ~ '^[a-z][a-z0-9-]*$' AND char_length(btrim("label")) > 0
  AND (("kind" = 'weight' AND "quantityScale" = 3) OR ("kind" = 'count' AND "quantityScale" = 0))
);
ALTER TABLE "Product" ADD CONSTRAINT "Product_fields_check" CHECK (
  char_length(btrim("name")) > 0 AND char_length(btrim("description")) > 0
  AND "price" > 0 AND "price" <= 9999999999.99 AND "price" <> 'NaN'::numeric
  AND "currency" = 'DOP' AND "stock" >= 0 AND "stock" <= 99999999999.999 AND "stock" <> 'NaN'::numeric
  AND "quantityScale" IN (0, 3) AND "stock" = trunc("stock", "quantityScale") AND "version" >= 1
  AND (("hiddenAt" IS NULL AND "hiddenReason" IS NULL)
       OR ("hiddenAt" IS NOT NULL AND char_length(btrim("hiddenReason")) > 0 AND "hiddenReason" IS NOT NULL))
);
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_fields_check" CHECK (
  char_length("storageKey") > 0 AND "mime" IN ('image/jpeg', 'image/png', 'image/webp')
  AND "sizeBytes" BETWEEN 1 AND 5242880 AND "width" > 0 AND "height" > 0
  AND ("expiresAt" IS NULL OR "expiresAt" > "createdAt")
);
ALTER TABLE "ProductImage" ADD CONSTRAINT "ProductImage_position_check" CHECK ("position" BETWEEN 0 AND 4);
ALTER TABLE "Session" ADD CONSTRAINT "Session_fields_check" CHECK (
  "tokenHash" ~ '^[0-9a-f]{64}$' AND "credentialVersion" >= 1
  AND "absoluteExpiresAt" > "createdAt" AND "lastUserActivityAt" >= "createdAt"
);
ALTER TABLE "PasswordReset" ADD CONSTRAINT "PasswordReset_fields_check" CHECK (
  "tokenHash" ~ '^[0-9a-f]{64}$' AND "expiresAt" > "createdAt"
  AND ("usedAt" IS NULL OR "usedAt" >= "createdAt") AND ("revokedAt" IS NULL OR "revokedAt" >= "createdAt")
);
ALTER TABLE "ModerationEvent" ADD CONSTRAINT "ModerationEvent_target_check" CHECK (
  ("producerId" IS NOT NULL AND "productId" IS NULL AND "action" IN ('approve', 'reject', 'suspend', 'reactivate'))
  OR ("producerId" IS NULL AND "productId" IS NOT NULL AND "action" IN ('hide', 'unhide'))
);
ALTER TABLE "ModerationEvent" ADD CONSTRAINT "ModerationEvent_reason_check" CHECK (
  char_length("beforeState") > 0 AND char_length("afterState") > 0
  AND ("action" NOT IN ('reject', 'suspend', 'hide') OR ("reason" IS NOT NULL AND char_length(btrim("reason")) > 0))
);

COMMIT;

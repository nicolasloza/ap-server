-- Reset previous schema objects
DROP TABLE IF EXISTS "property_images" CASCADE;
DROP TABLE IF EXISTS "properties" CASCADE;
DROP TYPE IF EXISTS "Operation" CASCADE;
DROP TYPE IF EXISTS "Currency" CASCADE;

DROP TABLE IF EXISTS "property_image" CASCADE;
DROP TABLE IF EXISTS "property" CASCADE;
DROP TABLE IF EXISTS "currency" CASCADE;
DROP TABLE IF EXISTS "neighborhood" CASCADE;
DROP TABLE IF EXISTS "type" CASCADE;
DROP TABLE IF EXISTS "operation" CASCADE;
DROP TABLE IF EXISTS "user" CASCADE;

-- New tables
CREATE TABLE "user" (
    "id" SERIAL NOT NULL,
    "username" VARCHAR(50) NOT NULL,
    "password" VARCHAR(255) NOT NULL,
    "is_admin" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "created_by" INTEGER NOT NULL,
    "updated_at" TIMESTAMP,
    "updated_by" INTEGER,
    "deleted_at" TIMESTAMPTZ,
    "deleted_by" INTEGER,
    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "currency" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(15) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "created_by" INTEGER NOT NULL,
    "deleted_at" TIMESTAMPTZ,
    "deleted_by" INTEGER,
    CONSTRAINT "currency_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "neighborhood" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(15) NOT NULL,
    "commune" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "created_by" INTEGER NOT NULL,
    "deleted_at" TIMESTAMPTZ,
    "deleted_by" INTEGER,
    CONSTRAINT "neighborhood_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "type" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(15) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "created_by" INTEGER NOT NULL,
    "deleted_at" TIMESTAMPTZ,
    "deleted_by" INTEGER,
    CONSTRAINT "type_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "operation" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(15) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "created_by" INTEGER NOT NULL,
    "deleted_at" TIMESTAMPTZ,
    "deleted_by" INTEGER,
    CONSTRAINT "operation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "property" (
    "id" SERIAL NOT NULL,
    "address" VARCHAR(20),
    "description" VARCHAR(200),
    "id_operation" INTEGER NOT NULL,
    "id_type" INTEGER NOT NULL,
    "price_usd" INTEGER NOT NULL,
    "price_arg" INTEGER NOT NULL,
    "rooms" INTEGER NOT NULL,
    "id_neighborhood" INTEGER NOT NULL,
    "covered_m2" INTEGER NOT NULL,
    "total_m2" INTEGER NOT NULL,
    "is_sold" BOOLEAN NOT NULL DEFAULT false,
    "is_reserved" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "created_by" INTEGER NOT NULL,
    "updated_at" TIMESTAMP,
    "updated_by" INTEGER,
    "deleted_at" TIMESTAMPTZ,
    "deleted_by" INTEGER,
    CONSTRAINT "property_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "property_image" (
    "id" SERIAL NOT NULL,
    "id_property" INTEGER NOT NULL,
    "url" VARCHAR(255) NOT NULL,
    "is_main" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "created_by" INTEGER NOT NULL,
    "deleted_at" TIMESTAMPTZ,
    "deleted_by" INTEGER,
    CONSTRAINT "property_image_pkey" PRIMARY KEY ("id")
);

-- Uniques
CREATE UNIQUE INDEX "user_username_key" ON "user"("username");
CREATE UNIQUE INDEX "currency_name_key" ON "currency"("name");
CREATE UNIQUE INDEX "neighborhood_name_key" ON "neighborhood"("name");
CREATE UNIQUE INDEX "type_name_key" ON "type"("name");
CREATE UNIQUE INDEX "operation_name_key" ON "operation"("name");

-- Indexes
CREATE INDEX "property_image_id_property_idx" ON "property_image"("id_property");

-- FKs from provided schema
ALTER TABLE "property"
  ADD CONSTRAINT "property_created_by_fkey"
  FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "property"
  ADD CONSTRAINT "property_updated_by_fkey"
  FOREIGN KEY ("updated_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "property"
  ADD CONSTRAINT "property_deleted_by_fkey"
  FOREIGN KEY ("deleted_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "currency"
  ADD CONSTRAINT "currency_created_by_fkey"
  FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "currency"
  ADD CONSTRAINT "currency_deleted_by_fkey"
  FOREIGN KEY ("deleted_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "neighborhood"
  ADD CONSTRAINT "neighborhood_created_by_fkey"
  FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "neighborhood"
  ADD CONSTRAINT "neighborhood_deleted_by_fkey"
  FOREIGN KEY ("deleted_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "property"
  ADD CONSTRAINT "property_id_neighborhood_fkey"
  FOREIGN KEY ("id_neighborhood") REFERENCES "neighborhood"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "property"
  ADD CONSTRAINT "property_id_operation_fkey"
  FOREIGN KEY ("id_operation") REFERENCES "operation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "property"
  ADD CONSTRAINT "property_id_type_fkey"
  FOREIGN KEY ("id_type") REFERENCES "type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "property_image"
  ADD CONSTRAINT "property_image_id_property_fkey"
  FOREIGN KEY ("id_property") REFERENCES "property"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "property_image"
  ADD CONSTRAINT "property_image_created_by_fkey"
  FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "property_image"
  ADD CONSTRAINT "property_image_deleted_by_fkey"
  FOREIGN KEY ("deleted_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "type"
  ADD CONSTRAINT "type_created_by_fkey"
  FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "type"
  ADD CONSTRAINT "type_deleted_by_fkey"
  FOREIGN KEY ("deleted_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "operation"
  ADD CONSTRAINT "operation_created_by_fkey"
  FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "operation"
  ADD CONSTRAINT "operation_deleted_by_fkey"
  FOREIGN KEY ("deleted_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

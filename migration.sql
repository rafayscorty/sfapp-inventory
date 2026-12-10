-- CreateEnum
CREATE TYPE "LifecycleStatus" AS ENUM ('ACTIVE', 'UNDER_REVIEW', 'RETIRED');

-- CreateEnum
CREATE TYPE "LicenseModel" AS ENUM ('SEAT_BASED', 'UNLIMITED', 'UNKNOWN');

-- CreateTable
CREATE TABLE "Department" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Application" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "vendor" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "websiteUrl" TEXT,
    "nameKey" TEXT NOT NULL,
    "vendorKey" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "owningDepartmentId" TEXT NOT NULL,
    "status" "LifecycleStatus" NOT NULL DEFAULT 'ACTIVE',
    "licenseModel" "LicenseModel" NOT NULL DEFAULT 'UNKNOWN',
    "purchasedSeats" INTEGER,
    "assignedSeats" INTEGER,
    "seatsConfirmedAt" TIMESTAMP(3),
    "seatsConfirmedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedBy" TEXT,
    "archivedAt" TIMESTAMP(3),
    "archivedBy" TEXT,

    CONSTRAINT "Application_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationDepartment" (
    "applicationId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApplicationDepartment_pkey" PRIMARY KEY ("applicationId","departmentId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Department_nameKey_key" ON "Department"("nameKey");

-- CreateIndex
CREATE UNIQUE INDEX "Category_nameKey_key" ON "Category"("nameKey");

-- CreateIndex
CREATE INDEX "Application_nameKey_vendorKey_idx" ON "Application"("nameKey", "vendorKey");

-- CreateIndex
CREATE INDEX "Application_archivedAt_idx" ON "Application"("archivedAt");

-- CreateIndex
CREATE INDEX "Application_categoryId_idx" ON "Application"("categoryId");

-- CreateIndex
CREATE INDEX "Application_owningDepartmentId_idx" ON "Application"("owningDepartmentId");

-- CreateIndex
CREATE INDEX "ApplicationDepartment_departmentId_idx" ON "ApplicationDepartment"("departmentId");

-- AddForeignKey
ALTER TABLE "Application" ADD CONSTRAINT "Application_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Application" ADD CONSTRAINT "Application_owningDepartmentId_fkey" FOREIGN KEY ("owningDepartmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationDepartment" ADD CONSTRAINT "ApplicationDepartment_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationDepartment" ADD CONSTRAINT "ApplicationDepartment_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Business-rule constraints that Prisma's schema language cannot express.
-- ---------------------------------------------------------------------------

-- Seat counts are whole numbers >= 0; NULL means "unknown".
ALTER TABLE "Application"
  ADD CONSTRAINT "Application_purchasedSeats_nonnegative" CHECK ("purchasedSeats" IS NULL OR "purchasedSeats" >= 0),
  ADD CONSTRAINT "Application_assignedSeats_nonnegative" CHECK ("assignedSeats" IS NULL OR "assignedSeats" >= 0),
  -- Seat figures only exist for seat-based licenses.
  ADD CONSTRAINT "Application_seats_only_when_seat_based" CHECK (
    "licenseModel" = 'SEAT_BASED'
    OR ("purchasedSeats" IS NULL AND "assignedSeats" IS NULL AND "seatsConfirmedAt" IS NULL)
  ),
  -- Website links must be http(s).
  ADD CONSTRAINT "Application_websiteUrl_http" CHECK ("websiteUrl" IS NULL OR "websiteUrl" ~* '^https?://');

-- The owning department must also be one of the application's using departments.
-- Checked at COMMIT (deferred) so an application and its links can be written
-- in the same transaction in any order.
CREATE FUNCTION "application_owner_is_linked"() RETURNS trigger AS $$
DECLARE
  app_id TEXT;
BEGIN
  IF TG_TABLE_NAME = 'Application' THEN
    app_id := NEW."id";
  ELSE
    app_id := OLD."applicationId";
  END IF;

  IF EXISTS (
    SELECT 1 FROM "Application" a
    WHERE a."id" = app_id
      AND NOT EXISTS (
        SELECT 1 FROM "ApplicationDepartment" ad
        WHERE ad."applicationId" = a."id" AND ad."departmentId" = a."owningDepartmentId"
      )
  ) THEN
    RAISE EXCEPTION 'Owning department must also be a using department (application %)', app_id
      USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER "Application_owner_is_linked"
  AFTER INSERT OR UPDATE OF "owningDepartmentId" ON "Application"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION "application_owner_is_linked"();

CREATE CONSTRAINT TRIGGER "ApplicationDepartment_owner_is_linked"
  AFTER UPDATE OR DELETE ON "ApplicationDepartment"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION "application_owner_is_linked"();

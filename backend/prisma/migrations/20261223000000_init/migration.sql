-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "RecordStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'CORRECTION_REQUIRED', 'VERIFIED', 'APPROVED', 'REJECTED', 'LOCKED');

-- CreateEnum
CREATE TYPE "ActiveStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "AccessScope" AS ENUM ('LOCATION', 'ASSIGNED');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'IN_REVIEW', 'VERIFIED', 'APPROVED', 'REJECTED', 'CORRECTION_REQUIRED', 'FLAGGED', 'RESOLVED');

-- CreateTable
CREATE TABLE "locations" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "country_code" TEXT NOT NULL,
    "timezone" TEXT NOT NULL,
    "currency_code" TEXT NOT NULL,
    "default_language" TEXT NOT NULL,
    "date_format" TEXT NOT NULL,
    "status" "ActiveStatus" NOT NULL DEFAULT 'ACTIVE',
    "settings" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "location_settings" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "location_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "access_level" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "scope" "AccessScope" NOT NULL DEFAULT 'LOCATION',

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "status" "ActiveStatus" NOT NULL DEFAULT 'ACTIVE',
    "is_platform_admin" BOOLEAN NOT NULL DEFAULT false,
    "must_change_password" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_location_memberships" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "status" "ActiveStatus" NOT NULL DEFAULT 'ACTIVE',
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_location_memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "authentication_sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "authentication_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "states" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "status" "ActiveStatus" NOT NULL DEFAULT 'ACTIVE',
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "states_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "districts" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "state_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "status" "ActiveStatus" NOT NULL DEFAULT 'ACTIVE',
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "districts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blocks" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "district_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "status" "ActiveStatus" NOT NULL DEFAULT 'ACTIVE',
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "villages" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "block_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "status" "ActiveStatus" NOT NULL DEFAULT 'ACTIVE',
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "villages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "zones" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "status" "ActiveStatus" NOT NULL DEFAULT 'ACTIVE',
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "zones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grower_groups" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "zone_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "group_type" TEXT NOT NULL,
    "status" "ActiveStatus" NOT NULL DEFAULT 'ACTIVE',
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "grower_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_geo_assignments" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "zone_id" UUID,
    "grower_group_id" UUID,
    "village_id" UUID,
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_geo_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "farmer_assignments" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "farmer_id" UUID NOT NULL,
    "assigned_at" TIMESTAMPTZ(3) NOT NULL,
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "farmer_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "farmers" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "village_id" UUID NOT NULL,
    "grower_group_id" UUID NOT NULL,
    "farmer_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contact" TEXT,
    "id_type" TEXT,
    "id_number_encrypted" TEXT,
    "id_number_last4" TEXT,
    "photo_key" TEXT,
    "consent_at" TIMESTAMPTZ(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "farmers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "households" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "farmer_id" UUID NOT NULL,
    "member_count" INTEGER NOT NULL,
    "details" TEXT,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "households_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_accounts" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "farmer_id" UUID NOT NULL,
    "account_holder" TEXT NOT NULL,
    "account_number_encrypted" TEXT NOT NULL,
    "account_number_last4" TEXT NOT NULL,
    "ifsc" TEXT NOT NULL,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "farms" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "village_id" UUID NOT NULL,
    "farm_code" TEXT NOT NULL,
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "total_area" DECIMAL(14,3) NOT NULL,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "farms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "farm_ownership" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "farm_id" UUID NOT NULL,
    "farmer_id" UUID NOT NULL,
    "ownership_type" TEXT NOT NULL,
    "share" DECIMAL(14,3) NOT NULL,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "farm_ownership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plots" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "farm_id" UUID NOT NULL,
    "plot_code" TEXT NOT NULL,
    "area" DECIMAL(14,3) NOT NULL,
    "organic_area" DECIMAL(14,3),
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "plots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crops" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "crop_code" TEXT NOT NULL,
    "status" "ActiveStatus" NOT NULL DEFAULT 'ACTIVE',
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crops_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seed_varieties" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "crop_id" UUID NOT NULL,
    "seed_type" TEXT NOT NULL,
    "variety_name" TEXT NOT NULL,
    "status" "ActiveStatus" NOT NULL DEFAULT 'ACTIVE',
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "seed_varieties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crop_seasons" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "approved_by_id" UUID,
    "approved_at" TIMESTAMPTZ(3),
    "closed_at" TIMESTAMPTZ(3),
    "status" "ActiveStatus" NOT NULL DEFAULT 'ACTIVE',
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crop_seasons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plot_seasons" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "plot_id" UUID NOT NULL,
    "crop_id" UUID NOT NULL,
    "crop_season_id" UUID NOT NULL,
    "farming_method" TEXT NOT NULL,
    "crop_stage" TEXT,
    "previous_crop" TEXT,
    "soil_notes" TEXT,
    "pest_notes" TEXT,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "plot_seasons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plot_season_seeds" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "plot_season_id" UUID NOT NULL,
    "seed_variety_id" UUID NOT NULL,
    "quantity" DECIMAL(14,3) NOT NULL,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "plot_season_seeds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "irrigation_records" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "plot_season_id" UUID NOT NULL,
    "source" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "water_used" DECIMAL(14,3),
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "irrigation_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agricultural_inputs" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "status" "ActiveStatus" NOT NULL DEFAULT 'ACTIVE',
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "agricultural_inputs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "input_applications" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "plot_season_id" UUID NOT NULL,
    "agricultural_input_id" UUID NOT NULL,
    "quantity" DECIMAL(14,3) NOT NULL,
    "applied_on" DATE NOT NULL,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "input_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crop_estimates" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "plot_season_id" UUID NOT NULL,
    "expected_quantity" DECIMAL(14,3) NOT NULL,
    "estimated_on" DATE NOT NULL,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crop_estimates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "production_records" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "plot_season_id" UUID NOT NULL,
    "quantity" DECIMAL(14,3) NOT NULL,
    "unit" TEXT NOT NULL,
    "harvest_date" DATE NOT NULL,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "production_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "field_visits" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "farmer_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "visit_type" TEXT NOT NULL,
    "findings" TEXT,
    "corrective_action" TEXT,
    "visited_on" DATE NOT NULL,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "field_visits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_sessions" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "village_id" UUID NOT NULL,
    "topic" TEXT NOT NULL,
    "photo_key" TEXT,
    "held_on" DATE NOT NULL,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "training_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_attendance" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "training_session_id" UUID NOT NULL,
    "farmer_id" UUID NOT NULL,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "training_attendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certification_records" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "farmer_id" UUID NOT NULL,
    "standard" TEXT NOT NULL,
    "certification_status" TEXT NOT NULL,
    "valid_until" DATE,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "certification_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "environmental_records" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "farm_id" UUID,
    "plot_id" UUID,
    "record_type" TEXT NOT NULL,
    "observed_at" TIMESTAMPTZ(3) NOT NULL,
    "data" JSONB,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "environmental_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "social_records" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "farmer_id" UUID,
    "household_id" UUID,
    "assessment_type" TEXT NOT NULL,
    "data" JSONB,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "social_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "economic_records" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "farmer_id" UUID,
    "farm_id" UUID,
    "record_type" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "data" JSONB,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "economic_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "compliance_records" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "farmer_id" UUID,
    "farm_id" UUID,
    "record_type" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "data" JSONB,
    "status" "RecordStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "submitted_by_id" UUID,
    "verified_by_id" UUID,
    "approved_by_id" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "verified_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "compliance_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attachments" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "farmer_id" UUID,
    "farm_id" UUID,
    "file_key" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "file_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "upload_status" TEXT NOT NULL,
    "uploaded_by_id" UUID NOT NULL,
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attachments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "submission_reviews" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "record_type" TEXT NOT NULL,
    "record_id" UUID NOT NULL,
    "submitted_by_id" UUID NOT NULL,
    "reviewer_id" UUID,
    "comment" TEXT,
    "reviewed_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',

    CONSTRAINT "submission_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "record_status_history" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "record_type" TEXT NOT NULL,
    "record_id" UUID NOT NULL,
    "from_status" TEXT,
    "to_status" TEXT NOT NULL,
    "changed_by_id" UUID NOT NULL,
    "reason" TEXT,
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "record_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "location_id" UUID,
    "user_id" UUID,
    "entity" TEXT NOT NULL,
    "record_id" UUID,
    "action" TEXT NOT NULL,
    "old_value" JSONB,
    "new_value" JSONB,
    "reason" TEXT,
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sync_records" (
    "id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "client_id" UUID NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "record_id" UUID,
    "status" TEXT NOT NULL,
    "error" TEXT,
    "synced_at" TIMESTAMPTZ(3),
    "locked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sync_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "locations_slug_key" ON "locations"("slug");

-- CreateIndex
CREATE INDEX "location_settings_location_id_idx" ON "location_settings"("location_id");

-- CreateIndex
CREATE UNIQUE INDEX "location_settings_location_id_key_key" ON "location_settings"("location_id", "key");

-- CreateIndex
CREATE UNIQUE INDEX "roles_key_key" ON "roles"("key");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_key_key" ON "permissions"("key");

-- CreateIndex
CREATE INDEX "role_permissions_role_id_idx" ON "role_permissions"("role_id");

-- CreateIndex
CREATE INDEX "role_permissions_permission_id_idx" ON "role_permissions"("permission_id");

-- CreateIndex
CREATE UNIQUE INDEX "role_permissions_role_id_permission_id_key" ON "role_permissions"("role_id", "permission_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "user_location_memberships_user_id_idx" ON "user_location_memberships"("user_id");

-- CreateIndex
CREATE INDEX "user_location_memberships_role_id_idx" ON "user_location_memberships"("role_id");

-- CreateIndex
CREATE INDEX "user_location_memberships_location_id_idx" ON "user_location_memberships"("location_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_location_memberships_user_id_location_id_key" ON "user_location_memberships"("user_id", "location_id");

-- CreateIndex
CREATE INDEX "authentication_sessions_user_id_idx" ON "authentication_sessions"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "authentication_sessions_token_hash_key" ON "authentication_sessions"("token_hash");

-- CreateIndex
CREATE INDEX "states_location_id_idx" ON "states"("location_id");

-- CreateIndex
CREATE UNIQUE INDEX "states_location_id_code_key" ON "states"("location_id", "code");

-- CreateIndex
CREATE INDEX "districts_state_id_idx" ON "districts"("state_id");

-- CreateIndex
CREATE INDEX "districts_location_id_idx" ON "districts"("location_id");

-- CreateIndex
CREATE UNIQUE INDEX "districts_location_id_code_key" ON "districts"("location_id", "code");

-- CreateIndex
CREATE INDEX "blocks_district_id_idx" ON "blocks"("district_id");

-- CreateIndex
CREATE INDEX "blocks_location_id_idx" ON "blocks"("location_id");

-- CreateIndex
CREATE UNIQUE INDEX "blocks_location_id_code_key" ON "blocks"("location_id", "code");

-- CreateIndex
CREATE INDEX "villages_block_id_idx" ON "villages"("block_id");

-- CreateIndex
CREATE INDEX "villages_location_id_idx" ON "villages"("location_id");

-- CreateIndex
CREATE UNIQUE INDEX "villages_location_id_code_key" ON "villages"("location_id", "code");

-- CreateIndex
CREATE INDEX "zones_location_id_idx" ON "zones"("location_id");

-- CreateIndex
CREATE UNIQUE INDEX "zones_location_id_code_key" ON "zones"("location_id", "code");

-- CreateIndex
CREATE INDEX "grower_groups_zone_id_idx" ON "grower_groups"("zone_id");

-- CreateIndex
CREATE INDEX "grower_groups_location_id_idx" ON "grower_groups"("location_id");

-- CreateIndex
CREATE UNIQUE INDEX "grower_groups_location_id_code_key" ON "grower_groups"("location_id", "code");

-- CreateIndex
CREATE INDEX "user_geo_assignments_user_id_idx" ON "user_geo_assignments"("user_id");

-- CreateIndex
CREATE INDEX "user_geo_assignments_zone_id_idx" ON "user_geo_assignments"("zone_id");

-- CreateIndex
CREATE INDEX "user_geo_assignments_grower_group_id_idx" ON "user_geo_assignments"("grower_group_id");

-- CreateIndex
CREATE INDEX "user_geo_assignments_village_id_idx" ON "user_geo_assignments"("village_id");

-- CreateIndex
CREATE INDEX "user_geo_assignments_location_id_idx" ON "user_geo_assignments"("location_id");

-- CreateIndex
CREATE INDEX "farmer_assignments_user_id_idx" ON "farmer_assignments"("user_id");

-- CreateIndex
CREATE INDEX "farmer_assignments_farmer_id_idx" ON "farmer_assignments"("farmer_id");

-- CreateIndex
CREATE INDEX "farmer_assignments_location_id_idx" ON "farmer_assignments"("location_id");

-- CreateIndex
CREATE UNIQUE INDEX "farmer_assignments_user_id_farmer_id_key" ON "farmer_assignments"("user_id", "farmer_id");

-- CreateIndex
CREATE INDEX "farmers_village_id_idx" ON "farmers"("village_id");

-- CreateIndex
CREATE INDEX "farmers_grower_group_id_idx" ON "farmers"("grower_group_id");

-- CreateIndex
CREATE INDEX "farmers_location_id_status_idx" ON "farmers"("location_id", "status");

-- CreateIndex
CREATE INDEX "farmers_name_idx" ON "farmers"("name");

-- CreateIndex
CREATE UNIQUE INDEX "farmers_location_id_farmer_code_key" ON "farmers"("location_id", "farmer_code");

-- CreateIndex
CREATE INDEX "households_farmer_id_idx" ON "households"("farmer_id");

-- CreateIndex
CREATE INDEX "households_location_id_status_idx" ON "households"("location_id", "status");

-- CreateIndex
CREATE INDEX "bank_accounts_farmer_id_idx" ON "bank_accounts"("farmer_id");

-- CreateIndex
CREATE INDEX "bank_accounts_location_id_status_idx" ON "bank_accounts"("location_id", "status");

-- CreateIndex
CREATE INDEX "farms_village_id_idx" ON "farms"("village_id");

-- CreateIndex
CREATE INDEX "farms_location_id_status_idx" ON "farms"("location_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "farms_location_id_farm_code_key" ON "farms"("location_id", "farm_code");

-- CreateIndex
CREATE INDEX "farm_ownership_farm_id_idx" ON "farm_ownership"("farm_id");

-- CreateIndex
CREATE INDEX "farm_ownership_farmer_id_idx" ON "farm_ownership"("farmer_id");

-- CreateIndex
CREATE INDEX "farm_ownership_location_id_status_idx" ON "farm_ownership"("location_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "farm_ownership_farm_id_farmer_id_key" ON "farm_ownership"("farm_id", "farmer_id");

-- CreateIndex
CREATE INDEX "plots_farm_id_idx" ON "plots"("farm_id");

-- CreateIndex
CREATE INDEX "plots_location_id_status_idx" ON "plots"("location_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "plots_location_id_plot_code_key" ON "plots"("location_id", "plot_code");

-- CreateIndex
CREATE INDEX "crops_location_id_idx" ON "crops"("location_id");

-- CreateIndex
CREATE UNIQUE INDEX "crops_location_id_crop_code_key" ON "crops"("location_id", "crop_code");

-- CreateIndex
CREATE INDEX "seed_varieties_crop_id_idx" ON "seed_varieties"("crop_id");

-- CreateIndex
CREATE INDEX "seed_varieties_location_id_idx" ON "seed_varieties"("location_id");

-- CreateIndex
CREATE UNIQUE INDEX "seed_varieties_location_id_crop_id_variety_name_key" ON "seed_varieties"("location_id", "crop_id", "variety_name");

-- CreateIndex
CREATE INDEX "crop_seasons_location_id_idx" ON "crop_seasons"("location_id");

-- CreateIndex
CREATE UNIQUE INDEX "crop_seasons_location_id_name_year_key" ON "crop_seasons"("location_id", "name", "year");

-- CreateIndex
CREATE INDEX "plot_seasons_plot_id_idx" ON "plot_seasons"("plot_id");

-- CreateIndex
CREATE INDEX "plot_seasons_crop_id_idx" ON "plot_seasons"("crop_id");

-- CreateIndex
CREATE INDEX "plot_seasons_crop_season_id_idx" ON "plot_seasons"("crop_season_id");

-- CreateIndex
CREATE INDEX "plot_seasons_location_id_status_idx" ON "plot_seasons"("location_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "plot_seasons_plot_id_crop_id_crop_season_id_key" ON "plot_seasons"("plot_id", "crop_id", "crop_season_id");

-- CreateIndex
CREATE INDEX "plot_season_seeds_plot_season_id_idx" ON "plot_season_seeds"("plot_season_id");

-- CreateIndex
CREATE INDEX "plot_season_seeds_seed_variety_id_idx" ON "plot_season_seeds"("seed_variety_id");

-- CreateIndex
CREATE INDEX "plot_season_seeds_location_id_status_idx" ON "plot_season_seeds"("location_id", "status");

-- CreateIndex
CREATE INDEX "irrigation_records_plot_season_id_idx" ON "irrigation_records"("plot_season_id");

-- CreateIndex
CREATE INDEX "irrigation_records_location_id_status_idx" ON "irrigation_records"("location_id", "status");

-- CreateIndex
CREATE INDEX "agricultural_inputs_location_id_idx" ON "agricultural_inputs"("location_id");

-- CreateIndex
CREATE UNIQUE INDEX "agricultural_inputs_location_id_name_key" ON "agricultural_inputs"("location_id", "name");

-- CreateIndex
CREATE INDEX "input_applications_plot_season_id_idx" ON "input_applications"("plot_season_id");

-- CreateIndex
CREATE INDEX "input_applications_agricultural_input_id_idx" ON "input_applications"("agricultural_input_id");

-- CreateIndex
CREATE INDEX "input_applications_location_id_status_idx" ON "input_applications"("location_id", "status");

-- CreateIndex
CREATE INDEX "crop_estimates_plot_season_id_idx" ON "crop_estimates"("plot_season_id");

-- CreateIndex
CREATE INDEX "crop_estimates_location_id_status_idx" ON "crop_estimates"("location_id", "status");

-- CreateIndex
CREATE INDEX "production_records_plot_season_id_idx" ON "production_records"("plot_season_id");

-- CreateIndex
CREATE INDEX "production_records_location_id_status_idx" ON "production_records"("location_id", "status");

-- CreateIndex
CREATE INDEX "field_visits_farmer_id_idx" ON "field_visits"("farmer_id");

-- CreateIndex
CREATE INDEX "field_visits_user_id_idx" ON "field_visits"("user_id");

-- CreateIndex
CREATE INDEX "field_visits_location_id_status_idx" ON "field_visits"("location_id", "status");

-- CreateIndex
CREATE INDEX "training_sessions_user_id_idx" ON "training_sessions"("user_id");

-- CreateIndex
CREATE INDEX "training_sessions_village_id_idx" ON "training_sessions"("village_id");

-- CreateIndex
CREATE INDEX "training_sessions_location_id_status_idx" ON "training_sessions"("location_id", "status");

-- CreateIndex
CREATE INDEX "training_attendance_training_session_id_idx" ON "training_attendance"("training_session_id");

-- CreateIndex
CREATE INDEX "training_attendance_farmer_id_idx" ON "training_attendance"("farmer_id");

-- CreateIndex
CREATE INDEX "training_attendance_location_id_status_idx" ON "training_attendance"("location_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "training_attendance_training_session_id_farmer_id_key" ON "training_attendance"("training_session_id", "farmer_id");

-- CreateIndex
CREATE INDEX "certification_records_farmer_id_idx" ON "certification_records"("farmer_id");

-- CreateIndex
CREATE INDEX "certification_records_location_id_status_idx" ON "certification_records"("location_id", "status");

-- CreateIndex
CREATE INDEX "environmental_records_farm_id_idx" ON "environmental_records"("farm_id");

-- CreateIndex
CREATE INDEX "environmental_records_plot_id_idx" ON "environmental_records"("plot_id");

-- CreateIndex
CREATE INDEX "environmental_records_location_id_status_idx" ON "environmental_records"("location_id", "status");

-- CreateIndex
CREATE INDEX "social_records_farmer_id_idx" ON "social_records"("farmer_id");

-- CreateIndex
CREATE INDEX "social_records_household_id_idx" ON "social_records"("household_id");

-- CreateIndex
CREATE INDEX "social_records_location_id_status_idx" ON "social_records"("location_id", "status");

-- CreateIndex
CREATE INDEX "economic_records_farmer_id_idx" ON "economic_records"("farmer_id");

-- CreateIndex
CREATE INDEX "economic_records_farm_id_idx" ON "economic_records"("farm_id");

-- CreateIndex
CREATE INDEX "economic_records_location_id_status_idx" ON "economic_records"("location_id", "status");

-- CreateIndex
CREATE INDEX "compliance_records_farmer_id_idx" ON "compliance_records"("farmer_id");

-- CreateIndex
CREATE INDEX "compliance_records_farm_id_idx" ON "compliance_records"("farm_id");

-- CreateIndex
CREATE INDEX "compliance_records_location_id_status_idx" ON "compliance_records"("location_id", "status");

-- CreateIndex
CREATE INDEX "attachments_farmer_id_idx" ON "attachments"("farmer_id");

-- CreateIndex
CREATE INDEX "attachments_farm_id_idx" ON "attachments"("farm_id");

-- CreateIndex
CREATE INDEX "attachments_location_id_idx" ON "attachments"("location_id");

-- CreateIndex
CREATE INDEX "submission_reviews_location_id_idx" ON "submission_reviews"("location_id");

-- CreateIndex
CREATE INDEX "submission_reviews_record_type_record_id_idx" ON "submission_reviews"("record_type", "record_id");

-- CreateIndex
CREATE INDEX "record_status_history_location_id_idx" ON "record_status_history"("location_id");

-- CreateIndex
CREATE INDEX "record_status_history_record_type_record_id_idx" ON "record_status_history"("record_type", "record_id");

-- CreateIndex
CREATE INDEX "audit_logs_location_id_idx" ON "audit_logs"("location_id");

-- CreateIndex
CREATE INDEX "audit_logs_location_id_created_at_idx" ON "audit_logs"("location_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_entity_record_id_idx" ON "audit_logs"("entity", "record_id");

-- CreateIndex
CREATE INDEX "sync_records_user_id_idx" ON "sync_records"("user_id");

-- CreateIndex
CREATE INDEX "sync_records_location_id_idx" ON "sync_records"("location_id");

-- CreateIndex
CREATE UNIQUE INDEX "sync_records_location_id_user_id_idempotency_key_key" ON "sync_records"("location_id", "user_id", "idempotency_key");

-- AddForeignKey
ALTER TABLE "location_settings" ADD CONSTRAINT "location_settings_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_location_memberships" ADD CONSTRAINT "user_location_memberships_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_location_memberships" ADD CONSTRAINT "user_location_memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_location_memberships" ADD CONSTRAINT "user_location_memberships_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "authentication_sessions" ADD CONSTRAINT "authentication_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "states" ADD CONSTRAINT "states_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "districts" ADD CONSTRAINT "districts_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "districts" ADD CONSTRAINT "districts_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "villages" ADD CONSTRAINT "villages_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "villages" ADD CONSTRAINT "villages_block_id_fkey" FOREIGN KEY ("block_id") REFERENCES "blocks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "zones" ADD CONSTRAINT "zones_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grower_groups" ADD CONSTRAINT "grower_groups_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grower_groups" ADD CONSTRAINT "grower_groups_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "zones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_geo_assignments" ADD CONSTRAINT "user_geo_assignments_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_geo_assignments" ADD CONSTRAINT "user_geo_assignments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_geo_assignments" ADD CONSTRAINT "user_geo_assignments_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "zones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_geo_assignments" ADD CONSTRAINT "user_geo_assignments_grower_group_id_fkey" FOREIGN KEY ("grower_group_id") REFERENCES "grower_groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_geo_assignments" ADD CONSTRAINT "user_geo_assignments_village_id_fkey" FOREIGN KEY ("village_id") REFERENCES "villages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farmer_assignments" ADD CONSTRAINT "farmer_assignments_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farmer_assignments" ADD CONSTRAINT "farmer_assignments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farmer_assignments" ADD CONSTRAINT "farmer_assignments_farmer_id_fkey" FOREIGN KEY ("farmer_id") REFERENCES "farmers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farmers" ADD CONSTRAINT "farmers_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farmers" ADD CONSTRAINT "farmers_village_id_fkey" FOREIGN KEY ("village_id") REFERENCES "villages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farmers" ADD CONSTRAINT "farmers_grower_group_id_fkey" FOREIGN KEY ("grower_group_id") REFERENCES "grower_groups"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "households" ADD CONSTRAINT "households_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "households" ADD CONSTRAINT "households_farmer_id_fkey" FOREIGN KEY ("farmer_id") REFERENCES "farmers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_farmer_id_fkey" FOREIGN KEY ("farmer_id") REFERENCES "farmers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farms" ADD CONSTRAINT "farms_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farms" ADD CONSTRAINT "farms_village_id_fkey" FOREIGN KEY ("village_id") REFERENCES "villages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farm_ownership" ADD CONSTRAINT "farm_ownership_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farm_ownership" ADD CONSTRAINT "farm_ownership_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "farm_ownership" ADD CONSTRAINT "farm_ownership_farmer_id_fkey" FOREIGN KEY ("farmer_id") REFERENCES "farmers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plots" ADD CONSTRAINT "plots_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plots" ADD CONSTRAINT "plots_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crops" ADD CONSTRAINT "crops_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seed_varieties" ADD CONSTRAINT "seed_varieties_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seed_varieties" ADD CONSTRAINT "seed_varieties_crop_id_fkey" FOREIGN KEY ("crop_id") REFERENCES "crops"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crop_seasons" ADD CONSTRAINT "crop_seasons_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plot_seasons" ADD CONSTRAINT "plot_seasons_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plot_seasons" ADD CONSTRAINT "plot_seasons_plot_id_fkey" FOREIGN KEY ("plot_id") REFERENCES "plots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plot_seasons" ADD CONSTRAINT "plot_seasons_crop_id_fkey" FOREIGN KEY ("crop_id") REFERENCES "crops"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plot_seasons" ADD CONSTRAINT "plot_seasons_crop_season_id_fkey" FOREIGN KEY ("crop_season_id") REFERENCES "crop_seasons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plot_season_seeds" ADD CONSTRAINT "plot_season_seeds_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plot_season_seeds" ADD CONSTRAINT "plot_season_seeds_plot_season_id_fkey" FOREIGN KEY ("plot_season_id") REFERENCES "plot_seasons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plot_season_seeds" ADD CONSTRAINT "plot_season_seeds_seed_variety_id_fkey" FOREIGN KEY ("seed_variety_id") REFERENCES "seed_varieties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "irrigation_records" ADD CONSTRAINT "irrigation_records_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "irrigation_records" ADD CONSTRAINT "irrigation_records_plot_season_id_fkey" FOREIGN KEY ("plot_season_id") REFERENCES "plot_seasons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agricultural_inputs" ADD CONSTRAINT "agricultural_inputs_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "input_applications" ADD CONSTRAINT "input_applications_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "input_applications" ADD CONSTRAINT "input_applications_plot_season_id_fkey" FOREIGN KEY ("plot_season_id") REFERENCES "plot_seasons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "input_applications" ADD CONSTRAINT "input_applications_agricultural_input_id_fkey" FOREIGN KEY ("agricultural_input_id") REFERENCES "agricultural_inputs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crop_estimates" ADD CONSTRAINT "crop_estimates_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crop_estimates" ADD CONSTRAINT "crop_estimates_plot_season_id_fkey" FOREIGN KEY ("plot_season_id") REFERENCES "plot_seasons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "production_records" ADD CONSTRAINT "production_records_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "production_records" ADD CONSTRAINT "production_records_plot_season_id_fkey" FOREIGN KEY ("plot_season_id") REFERENCES "plot_seasons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_visits" ADD CONSTRAINT "field_visits_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_visits" ADD CONSTRAINT "field_visits_farmer_id_fkey" FOREIGN KEY ("farmer_id") REFERENCES "farmers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_visits" ADD CONSTRAINT "field_visits_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_sessions" ADD CONSTRAINT "training_sessions_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_sessions" ADD CONSTRAINT "training_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_sessions" ADD CONSTRAINT "training_sessions_village_id_fkey" FOREIGN KEY ("village_id") REFERENCES "villages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_attendance" ADD CONSTRAINT "training_attendance_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_attendance" ADD CONSTRAINT "training_attendance_training_session_id_fkey" FOREIGN KEY ("training_session_id") REFERENCES "training_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_attendance" ADD CONSTRAINT "training_attendance_farmer_id_fkey" FOREIGN KEY ("farmer_id") REFERENCES "farmers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certification_records" ADD CONSTRAINT "certification_records_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certification_records" ADD CONSTRAINT "certification_records_farmer_id_fkey" FOREIGN KEY ("farmer_id") REFERENCES "farmers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "environmental_records" ADD CONSTRAINT "environmental_records_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "environmental_records" ADD CONSTRAINT "environmental_records_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "environmental_records" ADD CONSTRAINT "environmental_records_plot_id_fkey" FOREIGN KEY ("plot_id") REFERENCES "plots"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "social_records" ADD CONSTRAINT "social_records_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "social_records" ADD CONSTRAINT "social_records_farmer_id_fkey" FOREIGN KEY ("farmer_id") REFERENCES "farmers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "social_records" ADD CONSTRAINT "social_records_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "economic_records" ADD CONSTRAINT "economic_records_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "economic_records" ADD CONSTRAINT "economic_records_farmer_id_fkey" FOREIGN KEY ("farmer_id") REFERENCES "farmers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "economic_records" ADD CONSTRAINT "economic_records_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compliance_records" ADD CONSTRAINT "compliance_records_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compliance_records" ADD CONSTRAINT "compliance_records_farmer_id_fkey" FOREIGN KEY ("farmer_id") REFERENCES "farmers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compliance_records" ADD CONSTRAINT "compliance_records_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_farmer_id_fkey" FOREIGN KEY ("farmer_id") REFERENCES "farmers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission_reviews" ADD CONSTRAINT "submission_reviews_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "record_status_history" ADD CONSTRAINT "record_status_history_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_records" ADD CONSTRAINT "sync_records_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_records" ADD CONSTRAINT "sync_records_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

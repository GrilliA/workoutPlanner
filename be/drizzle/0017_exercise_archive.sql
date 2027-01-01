ALTER TABLE "workout_days" ADD COLUMN "archived_at" timestamp;--> statement-breakpoint
ALTER TABLE "exercises" ADD COLUMN "sort_order" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- No default while adding it: the exercises already there keep null, not the time of this migration.
ALTER TABLE "exercises" ADD COLUMN "created_at" timestamp;--> statement-breakpoint
ALTER TABLE "exercises" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "exercises" ADD COLUMN "archived_at" timestamp;--> statement-breakpoint
-- Until now the list had no order of its own: keep the one the database was returning.
UPDATE "exercises" SET "sort_order" = "ranked"."position"
FROM (
	SELECT "id", row_number() OVER (PARTITION BY "workout_id", "workout_day_id" ORDER BY ctid) - 1 AS "position"
	FROM "exercises"
) AS "ranked"
WHERE "exercises"."id" = "ranked"."id";

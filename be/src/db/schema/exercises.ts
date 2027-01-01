import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { exerciseCatalog } from "./exercisecatalog";
import { workoutDays } from "./workoutdays";
import { workouts } from "./workouts";

export const exercises = pgTable("exercises", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  sets: integer("sets"),
  reps: integer("reps"),
  notes: text("notes"),
  workoutId: integer("workout_id")
    .notNull()
    .references(() => workouts.id, { onDelete: "cascade" }),
  workoutDayId: integer("workout_day_id").references(() => workoutDays.id, {
    onDelete: "cascade",
  }),
  catalogId: text("catalog_id").references(() => exerciseCatalog.id, {
    onDelete: "set null",
  }),
  sortOrder: integer("sort_order").notNull().default(0),
  /** Null for the exercises written before this column: older than any session to come. */
  createdAt: timestamp("created_at").defaultNow(),
  /** Taken out of the program. The row stays, because the logged sets point to it. */
  archivedAt: timestamp("archived_at"),
});

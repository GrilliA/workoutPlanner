# schedule

Which program day falls on a date: weekday plan, single-program-day default, and the athlete's one-day overrides.

- **Used by:** athlete mobile (Home week strip, "cambia allenamento"), `sessions` (the day a session starts on), athlete home
- **Public API:** see `index.ts` — `workoutScheduleRouter`, `resolveWorkoutDayForDate`, `resolveWorkoutDaysForWeek`, type `ResolvedWorkoutDay`, `deleteScheduleOverridesOfUser` (account deletion step)
- **Depends on:** `programs` (program days, program ownership)
- **Backend routes:** `/api/workouts/:workoutId/schedule/today`, `/week`, `/overrides`, `/overrides/:date` (`routes.ts`, mounted in `routes/index.ts` behind the program ownership check)
- **Tables:** `workoutscheduleoverrides`
- **Touches also (reads):** `workoutdays`, `workoutdayweekdays` (owned by `programs`)
- **Contract:** `mobile/src/api/schemas/schedule.ts`
- Weekday and date helpers (`Weekday`, `getRomeWeekday`, `parseScheduledDate`) live in `utils/romeCalendar.ts`: `programs` validates weekdays with them too.

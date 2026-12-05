# assignments

Programs assigned to clients: the list ("Schede assegnate") and the new-assignment page (from a template, blank, or pasted TXT).

- **Used by:** `pages/coach/assignments`, `pages/coach/assignments/new`
- **Public API:** `AssignmentsPage`, `NewAssignmentPage`
- **Depends on:** `programs` (`SchedaTxtPaste`, `mapDraftToProgramInput`)
- **Backend:** `be/src/modules/assignments` (`/coach/assignments*`)
- **Contract:** `fe/src/api/schemas/coach.ts` (`coachAssignmentSchema`)

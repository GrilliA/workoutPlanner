// Public API of the assignments module. Outside src/modules/assignments import only from here.
export { assignmentsRouter } from "./routes/assignments";
export { coachAssignmentsRouter } from "./routes/coachassignments";
export { daysUntilExpiry } from "./services/assignmentStatus";
export {
  getActiveAssignmentForAthlete,
  getUpcomingAssignmentForAthlete,
  getCoachDashboardStats,
  listAthleteAssignmentsForCoach,
  listCoachRecentActivity,
} from "./services/coachDashboard";
export { deleteAssignmentsOfUser, revokeCoachAssignments } from "./services/programAssignment";

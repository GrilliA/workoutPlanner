import type { ApiErrorBody } from "../../utils/commonErrors";

export const COACHING_ERRORS = {
  invalidAthleteId: { error: "Invalid athlete id", code: "coaching.invalidAthleteId" },
  clientNotFound: { error: "Client not found", code: "coaching.clientNotFound" },
  inviteCodeRequired: { error: "Invite code is required", code: "coaching.inviteCodeRequired" },
  invalidInviteCode: { error: "Invalid invite code", code: "coaching.invalidInviteCode" },
  alreadyLinked: {
    error: "Already linked to a coach. Unlink first to join another.",
    code: "coaching.alreadyLinked",
  },
  linkFailed: { error: "Failed to link coach", code: "coaching.linkFailed" },
  noLinkedCoach: { error: "No linked coach", code: "coaching.noLinkedCoach" },
} as const satisfies Record<string, ApiErrorBody>;

export type CoachingError = (typeof COACHING_ERRORS)[keyof typeof COACHING_ERRORS];

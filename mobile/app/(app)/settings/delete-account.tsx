import { DeleteAccountScreen } from "../../../src/features/auth";
import { deleteNewProgramDraft } from "../../../src/features/programs";
import { forgetOfflineSessions } from "../../../src/features/sessions";

export default function DeleteAccountRoute() {
  // Nothing the athlete wrote stays on the phone.
  const forgetAthlete = (userId: number) => {
    forgetOfflineSessions(userId);
    deleteNewProgramDraft(userId);
  };

  return <DeleteAccountScreen onDeleted={forgetAthlete} />;
}

import { DeleteAccountScreen } from "../../../src/features/auth";
import { forgetOfflineSessions } from "../../../src/features/sessions";

export default function DeleteAccountRoute() {
  return <DeleteAccountScreen onDeleted={forgetOfflineSessions} />;
}

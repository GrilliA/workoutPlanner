import { useSyncExternalStore } from "react";
import { HomeScreen } from "../../src/features/home";
import {
  getOfflineSession,
  OfflineSessionBanner,
  subscribeOfflineSession,
} from "../../src/features/sessions";

export default function HomeRoute() {
  const offlineSession = useSyncExternalStore(
    subscribeOfflineSession,
    getOfflineSession,
  );
  const isSessionSyncing = offlineSession?.log.pendingClose != null;

  return (
    <HomeScreen
      offlineSessionBanner={<OfflineSessionBanner />}
      isSessionSyncing={isSessionSyncing}
    />
  );
}

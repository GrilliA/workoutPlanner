import { HomeScreen } from "../../src/features/home";
import { OfflineSessionBanner } from "../../src/features/sessions";

export default function HomeRoute() {
  return <HomeScreen offlineSessionBanner={<OfflineSessionBanner />} />;
}

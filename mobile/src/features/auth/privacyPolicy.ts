import * as WebBrowser from "expo-web-browser";

const PRIVACY_POLICY_URL = "https://grillia.github.io/workoutPlanner/landing/privacy/";

export async function openPrivacyPolicy(): Promise<void> {
  await WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL);
}

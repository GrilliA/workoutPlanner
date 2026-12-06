import { AccountSettings } from "@features/auth";
import { SettingsTabs } from "./settingsTabs";

export default function SettingsPage() {
  return <AccountSettings tabs={<SettingsTabs activeTab="account" />} />;
}

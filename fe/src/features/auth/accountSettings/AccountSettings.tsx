import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "wouter";
import { ApiError, changePassword, updateProfile, useMutation } from "@api";
import { useAuth } from "../useAuth";
import { DeleteAccountSection } from "../deleteAccountSection";
import { Input } from "@components/input";
import { Button } from "@components/button";
import { toast } from "@components/toast";
import { getAvatarInitial, getDisplayName } from "@utils/displayName";
import "./style.css";

/** `tabs`: the settings section tabs, owned by the settings page. */
export function AccountSettings({ tabs }: { tabs: ReactNode }) {
  const { user, setUser, logout } = useAuth();
  const { t } = useTranslation("auth");
  const [, setLocation] = useLocation();

  const [name, setName] = useState(user?.name ?? "");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const saveProfile = useMutation({
    mutationFn: updateProfile,
    onSuccess: ({ user: updated }) => {
      setUser(updated);
      setName(updated.name ?? "");
      toast.success(t("account.profileSaved"));
    },
    onError: (err) => {
      toast.error(ApiError.messageFrom(err, t("account.profileFailed")));
    },
  });

  const savePassword = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(t("account.passwordSaved"));
    },
    onError: (err) => {
      toast.error(ApiError.messageFrom(err, t("account.passwordFailed")));
    },
  });

  if (!user) {
    return null;
  }

  const displayName = getDisplayName(user);

  const handleSaveProfile = () => {
    saveProfile.mutate({
      name: name.trim() || null,
    });
  };

  const handleChangePassword = () => {
    setPasswordError(null);

    if (newPassword !== confirmPassword) {
      setPasswordError(t("account.passwordsDiffer"));
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError(t("account.passwordTooShort"));
      return;
    }

    savePassword.mutate({ currentPassword, newPassword });
  };

  const handleLogout = async () => {
    await logout();
    setLocation("/login");
  };

  return (
    <div className="account-settings page-container">
      <header className="header">
        <p className="eyebrow">{t("account.eyebrow")}</p>
        <h1 className="title">{t("account.title")}</h1>
      </header>

      {tabs}

      <section className="profile-card" aria-labelledby="profile-title">
        <div className="avatar" aria-hidden="true">
          {getAvatarInitial(displayName)}
        </div>

        <div className="profile-copy">
          <h2 id="profile-title" className="profile-name">
            {displayName}
          </h2>
          <p className="profile-email">{user.email}</p>
        </div>
      </section>

      <section className="settings-section" aria-labelledby="profile-form-title">
        <h2 id="profile-form-title" className="section-title">
          {t("account.profile")}
        </h2>

        <div className="panel">
          <Input
            id="settings-name"
            label={t("fields.name")}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t("fields.namePlaceholder")}
            autoComplete="name"
          />

          <Input
            id="settings-email"
            label={t("fields.email")}
            value={user.email}
            disabled
            readOnly
          />

          <Button
            variant="primary"
            loading={saveProfile.isPending}
            onClick={() => void handleSaveProfile()}
          >
            {t("account.saveProfile")}
          </Button>
        </div>
      </section>

      <section className="settings-section" aria-labelledby="password-form-title">
        <h2 id="password-form-title" className="section-title">
          {t("account.password")}
        </h2>

        <div className="panel">
          <Input
            id="settings-current-password"
            label={t("account.currentPassword")}
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            autoComplete="current-password"
          />

          <Input
            id="settings-new-password"
            label={t("account.newPassword")}
            type="password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            autoComplete="new-password"
            minLength={8}
          />

          <Input
            id="settings-confirm-password"
            label={t("account.confirmPassword")}
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            minLength={8}
          />

          {passwordError ? (
            <p className="form-error" role="alert">
              {passwordError}
            </p>
          ) : null}

          <Button
            variant="secondary"
            loading={savePassword.isPending}
            onClick={() => void handleChangePassword()}
          >
            {t("account.savePassword")}
          </Button>
        </div>
      </section>

      <section className="settings-section">
        <Button variant="ghost" onClick={() => void handleLogout()}>
          {t("account.signOut")}
        </Button>
      </section>

      <DeleteAccountSection email={user.email} />
    </div>
  );
}

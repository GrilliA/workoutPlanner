import { deleteAccount, login, logout, type LoginInput } from "@api";
import { authStore } from "../authStore";

/**
 * Signs in only to delete the account. The sign-in never reaches `AuthProvider` (web is
 * coach-only, athletes come here too) and is closed again if the deletion fails.
 */
export async function deleteAccountWithLogin({ email, password }: LoginInput): Promise<void> {
  const { accessToken } = await login({ email, password });
  authStore.setAccessToken(accessToken);

  try {
    await deleteAccount({ password });
  } catch (error) {
    await logout().catch(() => undefined);
    throw error;
  } finally {
    authStore.clear();
  }
}

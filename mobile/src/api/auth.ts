import { z } from "zod";
import { ApiError, apiRequest, refreshAccessToken } from "./client";
import { MOBILE_CLIENT_HEADER, API_BASE } from "./config";
import { authStore } from "../features/auth";
import {
  authSessionSchema,
  loginRequestSchema,
  meResponseSchema,
  registerRequestSchema,
  updateProfileRequestSchema,
  changePasswordRequestSchema,
  deleteAccountRequestSchema,
  forgotPasswordRequestSchema,
  type LoginInput,
  type RegisterInput,
  type UpdateProfileInput,
  type ChangePasswordInput,
  type DeleteAccountInput,
  type ForgotPasswordInput,
} from "./schemas/auth";

export function login(input: LoginInput) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: input,
    requestSchema: loginRequestSchema,
    schema: authSessionSchema,
  });
}

export function register(input: RegisterInput) {
  return apiRequest("/auth/register", {
    method: "POST",
    body: input,
    requestSchema: registerRequestSchema,
    schema: authSessionSchema,
  });
}

export function getMe() {
  return apiRequest("/auth/me", {
    schema: meResponseSchema,
  });
}

export function updateProfile(input: UpdateProfileInput) {
  return apiRequest("/auth/me", {
    method: "PATCH",
    body: input,
    requestSchema: updateProfileRequestSchema,
    schema: meResponseSchema,
  });
}

export async function changePassword(
  input: Pick<ChangePasswordInput, "currentPassword" | "newPassword">,
): Promise<void> {
  const result = await apiRequest("/auth/password", {
    method: "PATCH",
    body: input,
    requestSchema: changePasswordRequestSchema,
    schema: z.object({ refreshToken: z.string().optional() }).or(z.undefined()),
  });

  if (result && "refreshToken" in result && result.refreshToken) {
    await authStore.setRefreshToken(result.refreshToken);
  }
}

const EXPIRED_TOKEN_CODE = "common.unauthorized";

const isExpiredAccessToken = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 401 && error.code === EXPIRED_TOKEN_CODE;

async function sendAccountDeletion(input: DeleteAccountInput): Promise<void> {
  await apiRequest("/auth/account", {
    method: "DELETE",
    body: input,
    requestSchema: deleteAccountRequestSchema,
    schema: z.undefined(),
  });
}

export async function requestPasswordReset(input: ForgotPasswordInput): Promise<void> {
  await apiRequest("/auth/forgot-password", {
    method: "POST",
    body: input,
    requestSchema: forgotPasswordRequestSchema,
    schema: z.undefined(),
  });
}

/**
 * Deletes the signed-in account. The client does not renew the token on this path, because a
 * 401 can also be a wrong password: only an expired token is renewed and the request repeated.
 * Never for another account: the athlete may have signed out and in again while waiting.
 */
export async function deleteAccount(input: DeleteAccountInput): Promise<void> {
  const userIdAtStart = authStore.getSavedUser()?.id;

  try {
    await sendAccountDeletion(input);
  } catch (error) {
    if (!isExpiredAccessToken(error)) {
      throw error;
    }

    const isSameAccount = () => authStore.getSavedUser()?.id === userIdAtStart;

    if (!isSameAccount()) {
      throw error;
    }

    const newAccessToken = await refreshAccessToken();

    if (!isSameAccount()) {
      throw error;
    }

    if (newAccessToken === null) {
      authStore.clear();
      throw error;
    }

    await sendAccountDeletion(input);
  }
}

export async function logout(): Promise<void> {
  const refreshToken = authStore.getRefreshToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Client": MOBILE_CLIENT_HEADER,
  };

  if (refreshToken) {
    headers["Content-Type"] = "application/json";
  }

  await fetch(`${API_BASE}/auth/logout`, {
    method: "POST",
    headers,
    body: refreshToken ? JSON.stringify({ refreshToken }) : undefined,
  });
}

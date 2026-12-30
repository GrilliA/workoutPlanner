import { z } from "zod";
import { apiRequest } from "./client";
import {
  authSessionSchema,
  loginRequestSchema,
  meResponseSchema,
  registerRequestSchema,
  updateProfileRequestSchema,
  changePasswordRequestSchema,
  forgotPasswordRequestSchema,
  resetPasswordWithTokenRequestSchema,
  type LoginInput,
  type RegisterInput,
  type UpdateProfileInput,
  type ChangePasswordInput,
  type ForgotPasswordInput,
  type ResetPasswordWithTokenInput,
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
  await apiRequest("/auth/password", {
    method: "PATCH",
    body: input,
    requestSchema: changePasswordRequestSchema,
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

export async function resetPassword(input: ResetPasswordWithTokenInput): Promise<void> {
  await apiRequest("/auth/reset-password", {
    method: "POST",
    body: input,
    requestSchema: resetPasswordWithTokenRequestSchema,
    schema: z.undefined(),
  });
}

export async function logout(): Promise<void> {
  await apiRequest("/auth/logout", {
    method: "POST",
    schema: z.undefined(),
  });
}

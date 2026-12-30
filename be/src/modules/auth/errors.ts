import type { ApiErrorBody } from "../../utils/commonErrors";

export const AUTH_ERRORS = {
  invalidRequest: { error: "Invalid request body", code: "auth.invalidRequest" },
  invalidEmail: { error: "Invalid email", code: "auth.invalidEmail" },
  passwordRequired: { error: "Password is required", code: "auth.passwordRequired" },
  passwordTooShort: {
    error: "Password must be at least 8 characters",
    code: "auth.passwordTooShort",
  },
  emailTaken: { error: "Email already registered", code: "auth.emailTaken" },
  invalidCredentials: { error: "Invalid email or password", code: "auth.invalidCredentials" },
  noProfileFields: { error: "At least one field is required", code: "auth.noProfileFields" },
  nameNotText: { error: "name must be a string", code: "auth.nameNotText" },
  currentPasswordRequired: {
    error: "currentPassword is required",
    code: "auth.currentPasswordRequired",
  },
  currentPasswordWrong: {
    error: "Current password is incorrect",
    code: "auth.currentPasswordWrong",
  },
  newPasswordSame: { error: "New password must be different", code: "auth.newPasswordSame" },
  resetTokenInvalid: {
    error: "Reset link is invalid or expired",
    code: "auth.resetTokenInvalid",
  },
  userNotFound: { error: "User not found", code: "auth.userNotFound" },
} as const satisfies Record<string, ApiErrorBody>;

export type AuthError = (typeof AUTH_ERRORS)[keyof typeof AUTH_ERRORS];

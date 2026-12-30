import { AUTH_ERRORS, type AuthError } from "../errors";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

export type RegisterInput = {
  email: string;
  password: string;
  name?: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

export const normalizeEmail = (email: string): string => email.trim().toLowerCase();

export const validateRegisterInput = (
  input: RegisterInput,
): { ok: true; value: RegisterInput } | { ok: false; error: AuthError } => {
  const email = normalizeEmail(input.email);

  if (!EMAIL_PATTERN.test(email)) {
    return { ok: false, error: AUTH_ERRORS.invalidEmail };
  }

  if (typeof input.password !== "string" || input.password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: AUTH_ERRORS.passwordTooShort };
  }

  const name =
    typeof input.name === "string" && input.name.trim().length > 0
      ? input.name.trim()
      : undefined;

  return {
    ok: true,
    value: { email, password: input.password, name },
  };
};

export const validateLoginInput = (
  input: LoginInput,
): { ok: true; value: LoginInput } | { ok: false; error: AuthError } => {
  const email = normalizeEmail(input.email);

  if (!EMAIL_PATTERN.test(email)) {
    return { ok: false, error: AUTH_ERRORS.invalidEmail };
  }

  if (typeof input.password !== "string" || input.password.length === 0) {
    return { ok: false, error: AUTH_ERRORS.passwordRequired };
  }

  return {
    ok: true,
    value: { email, password: input.password },
  };
};

export type UpdateProfileInput = {
  name?: string | null;
};

export type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
};

export const validateDeleteAccountInput = (
  body: unknown,
): { ok: true; value: { password: string } } | { ok: false; error: AuthError } => {
  const password = (body as { password?: unknown } | null | undefined)?.password;

  if (typeof password !== "string" || password.length === 0) {
    return { ok: false, error: AUTH_ERRORS.passwordRequired };
  }

  return { ok: true, value: { password } };
};

export const validateUpdateProfileInput = (
  body: unknown,
):
  | { ok: true; value: UpdateProfileInput }
  | { ok: false; error: AuthError } => {
  if (!body || typeof body !== "object") {
    return { ok: false, error: AUTH_ERRORS.invalidRequest };
  }

  const input = body as Record<string, unknown>;

  if (!("name" in input)) {
    return { ok: false, error: AUTH_ERRORS.noProfileFields };
  }

  if (input.name === null) {
    return { ok: true, value: { name: null } };
  }

  if (typeof input.name !== "string") {
    return { ok: false, error: AUTH_ERRORS.nameNotText };
  }

  const name = input.name.trim();

  return { ok: true, value: { name: name.length > 0 ? name : null } };
};

export const validateChangePasswordInput = (
  body: unknown,
):
  | { ok: true; value: ChangePasswordInput }
  | { ok: false; error: AuthError } => {
  if (!body || typeof body !== "object") {
    return { ok: false, error: AUTH_ERRORS.invalidRequest };
  }

  const input = body as Record<string, unknown>;
  const currentPassword =
    typeof input.currentPassword === "string" ? input.currentPassword : "";
  const newPassword = typeof input.newPassword === "string" ? input.newPassword : "";

  if (!currentPassword) {
    return { ok: false, error: AUTH_ERRORS.currentPasswordRequired };
  }

  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: AUTH_ERRORS.passwordTooShort };
  }

  if (currentPassword === newPassword) {
    return { ok: false, error: AUTH_ERRORS.newPasswordSame };
  }

  return { ok: true, value: { currentPassword, newPassword } };
};

export type ResetPasswordInput = {
  token: string;
  newPassword: string;
};

const readField = (body: unknown, field: string): unknown =>
  body && typeof body === "object" ? (body as Record<string, unknown>)[field] : undefined;

/** The value is the normalized email. */
export const validateForgotPasswordInput = (
  body: unknown,
): { ok: true; value: string } | { ok: false; error: AuthError } => {
  const input = readField(body, "email");
  const email = typeof input === "string" ? normalizeEmail(input) : "";

  if (!EMAIL_PATTERN.test(email)) {
    return { ok: false, error: AUTH_ERRORS.invalidEmail };
  }

  return { ok: true, value: email };
};

export const validateResetPasswordInput = (
  body: unknown,
): { ok: true; value: ResetPasswordInput } | { ok: false; error: AuthError } => {
  const token = readField(body, "token");
  const newPassword = readField(body, "newPassword");

  if (typeof newPassword !== "string" || newPassword.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: AUTH_ERRORS.passwordTooShort };
  }

  if (typeof token !== "string" || token === "") {
    return { ok: false, error: AUTH_ERRORS.resetTokenInvalid };
  }

  return { ok: true, value: { token, newPassword } };
};

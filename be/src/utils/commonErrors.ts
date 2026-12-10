// API error bodies: `error` is English text for logs and for app versions that predate codes,
// `code` is the key the web and mobile apps translate (packages/shared/src/i18n/locales/*/errors.json).

export const COMMON_ERRORS = {
  unauthorized: { error: "Unauthorized", code: "common.unauthorized" },
  forbidden: { error: "Forbidden", code: "common.forbidden" },
  tooManyAttempts: { error: "Too many attempts. Try again later", code: "common.tooManyAttempts" },
} as const;

export type ApiErrorBody = { readonly error: string; readonly code: string };

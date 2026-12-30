import i18next from "i18next";
import { z } from "zod";
import { SOURCE_LANGUAGE } from "@shared/i18n";
import { API_BASE } from "./config";
import { translateApiErrorCode } from "./errorCodeCopy";
import { translateApiErrorMessage } from "./knownErrorMessages";
import { apiErrorSchema } from "./schemas";
import { accessTokenSchema } from "./schemas/auth";
import { authStore } from "@features/auth";

const UNKNOWN_ERROR_MESSAGE = "Richiesta non riuscita";
const INVALID_RESPONSE_MESSAGE = "Risposta API non valida";

export class ApiError extends Error {
  readonly status: number;
  /** Error code from the backend (`auth.invalidCredentials`), when the endpoint sends one. */
  readonly code: string | undefined;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }


  static messageFrom(err: unknown, fallback: string): string {
    if (!(err instanceof ApiError)) {
      return fallback;
    }

    if (err.status === 0) {
      return i18next.t("networkUnavailable");
    }

    const codeCopy = translateApiErrorCode(err.code);

    if (codeCopy !== null) {
      return codeCopy;
    }

    if (err.status === 401) {
      return i18next.t("sessionExpired");
    }

    if (err.status >= 500) {
      return i18next.t("serverError");
    }

    // Modules that send no code yet: their English strings only have Italian copy.
    const isItalian = i18next.resolvedLanguage === SOURCE_LANGUAGE;
    const translated = isItalian ? translateApiErrorMessage(err.message) : null;

    if (translated !== null) {
      return translated;
    }

    return err.message.trim() !== "" ? err.message : fallback;
  }
}

export function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === "AbortError";
}

type RequestOptions<TResponse> = {
  method?: string;
  body?: unknown;
  requestSchema?: z.ZodType;
  schema: z.ZodType<TResponse>;
  signal?: AbortSignal;
};

/**
 * Endpoints where a 401 is the answer: the client never renews the token and repeats the call.
 * `/auth/account` is here because the refresh cookie is shared between tabs: a renewed token can
 * belong to another account, and the repeated DELETE would remove that one.
 */
const SESSION_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/logout",
  "/auth/account",
];

const isSessionPath = (path: string): boolean => SESSION_PATHS.includes(path);

const parseJsonBody = async (response: Response): Promise<unknown> => {
  if (response.status === 204) {
    return undefined;
  }

  const text = await response.text();

  if (!text) {
    return undefined;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiError(response.status, INVALID_RESPONSE_MESSAGE);
  }
};

let refreshPromise: Promise<string | null> | null = null;

const refreshAccessTokenDirect = async (): Promise<string | null> => {
  const response = await fetch(`${API_BASE}/auth/refresh`, {
    method: "POST",
    credentials: "include",
    headers: { Accept: "application/json" },
  }).catch(() => {
    throw new ApiError(0, "Connessione non disponibile");
  });

  if (response.status === 401) {
    authStore.clear();
    return null;
  }

  const json = await parseJsonBody(response);

  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(json);
    throw new ApiError(
      response.status,
      parsed.success ? parsed.data.error : UNKNOWN_ERROR_MESSAGE,
      parsed.success ? parsed.data.code : undefined,
    );
  }

  const parsed = accessTokenSchema.safeParse(json);

  if (!parsed.success) {
    throw new ApiError(response.status, INVALID_RESPONSE_MESSAGE);
  }

  return parsed.data.accessToken;
};

export const refreshAccessToken = async (): Promise<string | null> => {
  if (!refreshPromise) {
    refreshPromise = refreshAccessTokenDirect()
      .then((accessToken) => {
        if (accessToken) {
          authStore.setAccessToken(accessToken);
        }
        return accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

async function sendRequest<TResponse>(
  path: string,
  options: RequestOptions<TResponse>,
  isRetry = false,
): Promise<TResponse> {
  const { method = "GET", body, requestSchema, schema, signal } = options;
  const headers = new Headers({ Accept: "application/json" });
  let encodedBody: string | undefined;

  if (body !== undefined) {
    if (requestSchema) {
      const parsedBody = requestSchema.safeParse(body);

      if (!parsedBody.success) {
        const detail = parsedBody.error.issues[0]?.message ?? "dati non validi";
        throw new ApiError(400, detail);
      }

      encodedBody = JSON.stringify(parsedBody.data);
    } else {
      encodedBody = JSON.stringify(body);
    }

    headers.set("Content-Type", "application/json");
  }

  const accessToken = authStore.getAccessToken();

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: encodedBody,
    credentials: "include",
    signal,
  }).catch((err: unknown) => {
    if (isAbortError(err)) {
      throw err;
    }

    throw new ApiError(0, "Connessione non disponibile");
  });

  if (signal?.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }

  if (response.status === 401 && !isRetry && !isSessionPath(path)) {
    const newToken = await refreshAccessToken();

    if (signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }

    if (newToken) {
      return sendRequest(path, options, true);
    }

    authStore.clear();
  }

  const json = await parseJsonBody(response);

  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(json);
    throw new ApiError(
      response.status,
      parsed.success ? parsed.data.error : UNKNOWN_ERROR_MESSAGE,
      parsed.success ? parsed.data.code : undefined,
    );
  }

  const decoded = schema.safeParse(json);

  if (!decoded.success) {
    throw new ApiError(response.status, INVALID_RESPONSE_MESSAGE);
  }

  return decoded.data;
}

export async function apiRequest<TResponse>(
  path: string,
  options: RequestOptions<TResponse>,
): Promise<TResponse> {
  return sendRequest(path, options);
}

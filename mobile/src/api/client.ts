import i18next from "i18next";
import { z } from "zod";
import { SOURCE_LANGUAGE } from "@shared/i18n";
import { translateApiErrorCode } from "./errorCodeCopy";
import { API_BASE, MOBILE_CLIENT_HEADER } from "./config";
import { apiErrorSchema } from "./schemas";
import { accessTokenSchema } from "./schemas/auth";
import { authStore } from "../features/auth";
import {
  clearApiCache,
  dedupeRequest,
  dropCached,
  getCacheGeneration,
  readCached,
  readCachedStale,
  writeCached,
  type CachePolicy,
} from "./responseCache";

const KNOWN_API_ERROR_MESSAGES: Record<string, string> = {
  "Invite code is required": "Inserisci il codice invito.",
  "Unknown catalog exercise":
    "Un esercizio non è più nel catalogo: aggiorna la scheda e sceglilo di nuovo.",
  "Invalid invite code":
    "Codice invito non valido. Controlla con il tuo coach.",
  "Already linked to a coach. Unlink first to join another.":
    "Sei già collegato a un coach. Rimuovilo prima di collegarne un altro.",
  "No linked coach": "Nessun coach collegato.",
  "Workout is inactive": "Questa scheda non è attiva in questo momento.",
  "A coach program is in progress. Cancel the assignment to train on another program.":
    "Hai un programma del coach attivo: annullalo per allenarti su un'altra scheda.",
  "No active program assignment for this workout":
    "Questa scheda non ti è assegnata dal coach.",
  "No workout scheduled for today":
    "Nessun allenamento in programma per oggi.",
  "setPrescriptions must have at most 30 sets":
    "Un esercizio può avere al massimo 30 serie.",
  "sets must be an integer between 1 and 30":
    "Un esercizio può avere al massimo 30 serie.",
  "Too many sessions started. Try again later":
    "Hai avviato troppi allenamenti nelle ultime 24 ore. Riprova più tardi.",
};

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
    const translated = isItalian ? KNOWN_API_ERROR_MESSAGES[err.message] : undefined;
    if (translated) {
      return translated;
    }

    return err.message.trim() !== "" ? err.message : fallback;
  }
}

type RequestOptions<TResponse> = {
  method?: string;
  body?: unknown;
  requestSchema?: z.ZodType;
  schema: z.ZodType<TResponse>;
  cache?: CachePolicy;
};

const AUTH_PATH_PREFIX = "/auth/";

const isAuthPath = (path: string): boolean => path.startsWith(AUTH_PATH_PREFIX);

const parseJsonBody = async (response: Response): Promise<unknown> => {
  if (response.status === 204) {
    return undefined;
  }

  const text = await response.text();

  if (!text) {
    return undefined;
  }

  return JSON.parse(text) as unknown;
};

/** A write on a slow network fails as a network error instead of hanging the screen. */
const WRITE_TIMEOUT_MS = 8_000;

const toNetworkError = (error: unknown): ApiError => {
  const detail = error instanceof Error ? error.message : "network error";
  return new ApiError(0, `Rete: ${detail}`);
};

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    throw controller.signal.aborted
      ? new ApiError(0, "Rete: timeout")
      : toNetworkError(error);
  } finally {
    clearTimeout(timer);
  }
}

let refreshPromise: Promise<string | null> | null = null;

const refreshAccessTokenDirect = async (): Promise<string | null> => {
  const refreshToken = authStore.getRefreshToken();

  if (!refreshToken) {
    return null;
  }

  const response = await fetchWithTimeout(
    `${API_BASE}/auth/refresh`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Client": MOBILE_CLIENT_HEADER,
      },
      body: JSON.stringify({ refreshToken }),
    },
    WRITE_TIMEOUT_MS,
  );

  if (response.status === 401) {
    authStore.clear();
    return null;
  }

  if (!response.ok) {
    const json = await parseJsonBody(response);
    const parsed = apiErrorSchema.safeParse(json);
    throw new ApiError(
      response.status,
      parsed.success ? parsed.data.error : "Request failed",
      parsed.success ? parsed.data.code : undefined,
    );
  }

  const json: unknown = await response.json();
  const tokens = accessTokenSchema.parse(json);

  if (tokens.refreshToken) {
    await authStore.setRefreshToken(tokens.refreshToken);
  }

  return tokens.accessToken;
};

export const refreshAccessToken = async (): Promise<string | null> => {
  if (!refreshPromise) {
    refreshPromise = refreshAccessTokenDirect()
      .then((token) => {
        if (token) {
          authStore.setAccessToken(token);
        }
        return token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

async function sendRequestJson<TResponse>(
  path: string,
  options: RequestOptions<TResponse>,
  isRetry = false,
): Promise<{ json: unknown; status: number }> {
  const { method = "GET", body, requestSchema } = options;
  const headers = new Headers({
    Accept: "application/json",
    "X-Client": MOBILE_CLIENT_HEADER,
  });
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

  const init: RequestInit = { method, headers, body: encodedBody };
  const response =
    method === "GET"
      ? await fetch(`${API_BASE}${path}`, init).catch((error: unknown) => {
          throw toNetworkError(error);
        })
      : await fetchWithTimeout(`${API_BASE}${path}`, init, WRITE_TIMEOUT_MS);

  if (response.status === 401 && !isRetry && !isAuthPath(path)) {
    const newToken = await refreshAccessToken();

    if (newToken) {
      return sendRequestJson(path, options, true);
    }

    authStore.clear();
  }

  const json = await parseJsonBody(response);

  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(json);
    throw new ApiError(
      response.status,
      parsed.success ? parsed.data.error : "Request failed",
      parsed.success ? parsed.data.code : undefined,
    );
  }

  return { json, status: response.status };
}

function decodeJson<TResponse>(
  schema: z.ZodType<TResponse>,
  json: unknown,
  status: number,
): TResponse {
  const decoded = schema.safeParse(json);

  if (!decoded.success) {
    throw new ApiError(status, "Risposta API non valida");
  }

  return decoded.data;
}

async function cachedRequest<TResponse>(
  path: string,
  options: RequestOptions<TResponse>,
  policy: CachePolicy,
): Promise<TResponse> {
  const cached = await readCached(path, policy);

  if (cached !== null) {
    const decoded = options.schema.safeParse(cached);

    if (decoded.success) {
      return decoded.data;
    }

    dropCached(path, policy);
  }

  const generation = getCacheGeneration();

  try {
    const { json, status } = await dedupeRequest(path, () =>
      sendRequestJson(path, options).then((result) => {
        writeCached(path, policy, result.json, generation);
        return result;
      }),
    );

    return decodeJson(options.schema, json, status);
  } catch (err) {
    if (err instanceof ApiError && err.status === 0) {
      const stale = await readCachedStale(path, policy);

      if (stale !== null) {
        const decoded = options.schema.safeParse(stale);

        if (decoded.success) {
          return decoded.data;
        }
      }
    }

    throw err;
  }
}

export async function apiRequest<TResponse>(
  path: string,
  options: RequestOptions<TResponse>,
): Promise<TResponse> {
  const method = options.method ?? "GET";

  if (method === "GET" && options.cache) {
    return cachedRequest(path, options, options.cache);
  }

  const { json, status } = await sendRequestJson(path, options);
  const decoded = decodeJson(options.schema, json, status);

  if (method !== "GET") {
    clearApiCache();
  }

  return decoded;
}

authStore.onSessionCleared(clearApiCache);

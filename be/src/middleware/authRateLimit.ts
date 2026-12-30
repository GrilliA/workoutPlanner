import type { NextFunction, Request, Response } from "express";
import type { AuthenticatedRequest } from "../types/auth";
import { COMMON_ERRORS } from "../utils/commonErrors";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

type Attempt = {
  count: number;
  resetAt: number;
};

const attempts = new Map<string, Attempt>();

/** Only for a single route (`router.post(path, authRateLimit, …)`): `req.route` is not set in `router.use`. */
const getKey = (req: Request): string => {
  // The declared path: `req.path` changes with `/Login` or `/login/`, and each would get its own counter.
  const path: string = req.route.path;
  const user = (req as Partial<AuthenticatedRequest>).user;

  // After requireAuth the account is known: an email in the body must not open a new counter.
  if (user) {
    return `${path}:user:${user.id}`;
  }

  const email =
    req.body && typeof req.body === "object" && typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";

  return `${path}:${req.ip}:${email}`;
};

export function authRateLimit(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const now = Date.now();

  // ponytail: O(n) cleanup is enough for one API instance; use a shared store when scaling out.
  attempts.forEach((attempt, key) => {
    if (attempt.resetAt <= now) {
      attempts.delete(key);
    }
  });

  const key = getKey(req);
  const current = attempts.get(key);

  if (current && current.count >= MAX_ATTEMPTS) {
    res.setHeader("Retry-After", Math.ceil((current.resetAt - now) / 1000));
    res.status(429).json(COMMON_ERRORS.tooManyAttempts);
    return;
  }

  attempts.set(key, {
    count: (current?.count ?? 0) + 1,
    resetAt: current?.resetAt ?? now + WINDOW_MS,
  });

  next();
}

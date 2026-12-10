import type { Request, Response, NextFunction } from "express";
import type { AuthenticatedRequest, UserRole } from "../types/auth";
import { COMMON_ERRORS } from "../utils/commonErrors";

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as AuthenticatedRequest).user;

    if (!user || !roles.includes(user.role)) {
      res.status(403).json(COMMON_ERRORS.forbidden);
      return;
    }

    next();
  };
}

import { Role } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";

import { AppError } from "./errorHandler.js";

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError(401, "UNAUTHORIZED", "User not authenticated"));
    }

    if (!req.user.role || !roles.includes(req.user.role)) {
      return next(new AppError(403, "FORBIDDEN", "Insufficient role"));
    }

    return next();
  };
}

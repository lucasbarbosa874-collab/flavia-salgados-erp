import type { NextFunction, Request, Response } from "express";
import { Role } from "@prisma/client";
import jwt from "jsonwebtoken";
import { z } from "zod";

import { env } from "../lib/env.js";
import { AppError } from "./errorHandler.js";

const tokenPayloadSchema = z.object({
  sub: z.string().min(1),
  role: z.nativeEnum(Role),
  username: z.string().optional(),
});

export type AuthUser = {
  id: string;
  role: Role;
  username?: string;
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new AppError(401, "UNAUTHORIZED", "Missing or invalid authorization token");
    }

    const token = authHeader.slice("Bearer ".length).trim();
    const decoded = jwt.verify(token, env.JWT_SECRET);

    if (typeof decoded === "string") {
      throw new AppError(401, "UNAUTHORIZED", "Invalid authorization token");
    }

    const payload = tokenPayloadSchema.parse(decoded);

    req.user = {
      id: payload.sub,
      role: payload.role,
      username: payload.username,
    };

    next();
  } catch (_error) {
    next(new AppError(401, "UNAUTHORIZED", "Invalid or expired token"));
  }
}

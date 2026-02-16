import type { NextFunction, Request, Response } from "express";
import { Role } from "@prisma/client";
import jwt from "jsonwebtoken";
import { z } from "zod";

import { env } from "../lib/env.js";
import { AppError } from "./errorHandler.js";

const tokenPayloadSchema = z.object({
  sub: z.string().min(1),
  role: z.nativeEnum(Role).optional(),
  username: z.string().optional(),
});

export type AuthUser = {
  sub: string;
  id: string;
  role?: Role;
  username?: string;
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const unauthorized = () => next(new AppError(401, "UNAUTHORIZED", "Invalid token"));

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return unauthorized();
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    return unauthorized();
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);

    if (typeof decoded === "string") {
      return unauthorized();
    }

    const parsed = tokenPayloadSchema.safeParse(decoded);
    if (!parsed.success) {
      return unauthorized();
    }

    req.user = {
      sub: parsed.data.sub,
      id: parsed.data.sub,
      role: parsed.data.role,
      username: parsed.data.username,
    };

    return next();
  } catch {
    return unauthorized();
  }
}

export const authenticate = requireAuth;

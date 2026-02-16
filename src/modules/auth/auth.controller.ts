import type { NextFunction, Request, Response } from "express";

import { AppError } from "../../middlewares/errorHandler.js";
import { loginBodySchema } from "./auth.dto.js";
import { login } from "./auth.service.js";

export async function loginController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = loginBodySchema.parse(req.body);
    const result = await login(payload);

    return res.status(200).json({
      ok: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export function meController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError(401, "UNAUTHORIZED", "Invalid token");
    }

    console.log(`[auth] /me user=${req.user.id}`);

    return res.status(200).json({
      ok: true,
      data: {
        user: {
          id: req.user.sub,
          username: req.user.username ?? null,
          role: req.user.role ?? null,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
}

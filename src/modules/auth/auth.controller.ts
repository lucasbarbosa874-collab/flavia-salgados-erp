import type { NextFunction, Request, Response } from "express";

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

export const meController = (req: Request, res: Response) => {
  return res.json({
    ok: true,
    data: {
      user: {
        id: req.user?.sub ?? null,
        username: req.user?.username ?? null,
        role: req.user?.role ?? null,
      },
    },
  });
};

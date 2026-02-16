import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { env } from "../../lib/env.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../middlewares/errorHandler.js";
import type { LoginBody } from "./auth.dto.js";

export async function login(data: LoginBody) {
  const user = await prisma.user.findUnique({
    where: { username: data.username },
  });

  if (!user) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid username or password");
  }

  const isPasswordValid = await bcrypt.compare(data.password, user.passwordHash);

  if (!isPasswordValid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid username or password");
  }

  const token = jwt.sign(
    {
      sub: user.id,
      role: user.role,
      username: user.username,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"] },
  );

  return {
    token,
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      createdAt: user.createdAt,
    },
  };
}

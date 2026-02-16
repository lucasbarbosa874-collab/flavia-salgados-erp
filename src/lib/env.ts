import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(1),
  JWT_EXPIRES_IN: z.string().min(1).default("8h"),
  PORT: z.coerce.number().int().positive().default(3333),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(31).default(10),
});

export const env = envSchema.parse(process.env);

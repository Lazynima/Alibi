import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1).default("postgresql://alibi:alibi_dev_password@localhost:5432/alibi_db?schema=public"),
  JWT_ACCESS_SECRET: z.string().min(16).default("dev-alibi-access-secret-key-2026-x99"),
  JWT_REFRESH_SECRET: z.string().min(16).default("dev-alibi-refresh-secret-key-2026-y88"),
  ALLOWED_ORIGINS: z.string().default("http://localhost:5173"),
});

const parsed = EnvSchema.parse(process.env);

export const env = {
  ...parsed,
  allowedOriginsList: parsed.ALLOWED_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
};

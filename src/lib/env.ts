import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
});

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required on the server"),
});

const adminEnvSchema = z.object({
  ADMIN_EMAIL: z.string().email("ADMIN_EMAIL must be a valid email address"),
  ADMIN_PASSWORD: z.string().min(8, "ADMIN_PASSWORD must be at least 8 characters"),
  ADMIN_SESSION_SECRET: z
    .string()
    .min(32, "ADMIN_SESSION_SECRET must be at least 32 characters"),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type AdminEnv = z.infer<typeof adminEnvSchema>;

export function getPublicEnv(): PublicEnv {
  return publicEnvSchema.parse({
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  });
}

export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must never be called in the browser.");
  }

  return serverEnvSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL,
  });
}

export function getAdminEnv(): AdminEnv {
  if (typeof window !== "undefined") {
    throw new Error("getAdminEnv() must never be called in the browser.");
  }

  return adminEnvSchema.parse({
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
  });
}

export function getGeminiApiKey(): string | null {
  if (typeof window !== "undefined") {
    throw new Error("getGeminiApiKey() must never be called in the browser.");
  }

  const raw = process.env.GEMINI_API_KEY;
  if (!raw) return null;

  // Trim whitespace and strip accidental surrounding single/double quotes
  const cleaned = raw.trim().replace(/^["']+|["']+$/g, "").trim();
  return cleaned.length > 0 ? cleaned : null;
}

export function getGeminiKeyDiagnostics(apiKey: string | null): {
  present: boolean;
  length: number;
  format: "aistudio_aiza" | "scoped_aq" | "other" | "missing";
} {
  if (!apiKey) {
    return { present: false, length: 0, format: "missing" };
  }
  const format = apiKey.startsWith("AIza")
    ? "aistudio_aiza"
    : apiKey.startsWith("AQ.")
      ? "scoped_aq"
      : "other";
  return { present: true, length: apiKey.length, format };
}

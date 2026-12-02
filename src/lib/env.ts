import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
});

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required on the server"),
});

const integrationEnvSchema = z.object({
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CHAPA_SECRET_KEY: z.string().optional(),
  CHAPA_CALLBACK_URL: z.string().url().optional(),
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z.string().email().optional(),
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_FROM_NUMBER: z.string().optional(),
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
export type IntegrationEnv = z.infer<typeof integrationEnvSchema>;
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

export function getIntegrationEnv(): IntegrationEnv {
  if (typeof window !== "undefined") {
    throw new Error("getIntegrationEnv() must never be called in the browser.");
  }

  return integrationEnvSchema.parse({
    JWT_SECRET: process.env.JWT_SECRET,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    CHAPA_SECRET_KEY: process.env.CHAPA_SECRET_KEY,
    CHAPA_CALLBACK_URL: process.env.CHAPA_CALLBACK_URL,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,
    TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID,
    TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN,
    TWILIO_FROM_NUMBER: process.env.TWILIO_FROM_NUMBER,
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

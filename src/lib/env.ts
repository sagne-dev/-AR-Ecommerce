import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
});

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required on the server"),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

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

export function getGeminiApiKey(): string | null {
  if (typeof window !== "undefined") {
    throw new Error("getGeminiApiKey() must never be called in the browser.");
  }

  const key = process.env.GEMINI_API_KEY?.trim();
  return key ? key : null;
}

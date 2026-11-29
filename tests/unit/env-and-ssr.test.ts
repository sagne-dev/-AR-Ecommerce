import { describe, expect, it } from "vitest";
import { getPublicEnv, getServerEnv } from "@/lib/env";
import {
  assertBrowserEnvironment,
  isBrowserEnvironment,
} from "@/features/ar-try-on/utils/browser-guard";

describe("Environment configuration", () => {
  it("provides a default public app URL", () => {
    const env = getPublicEnv();
    expect(env.NEXT_PUBLIC_APP_URL).toMatch(/^https?:\/\//);
  });

  it("blocks getServerEnv() when window is defined", () => {
    expect(() => getServerEnv()).toThrow(
      "getServerEnv() must never be called in the browser.",
    );
  });
});

describe("Browser-only AR guard", () => {
  it("detects jsdom browser environment", () => {
    expect(isBrowserEnvironment()).toBe(true);
    expect(() => assertBrowserEnvironment("MediaPipe")).not.toThrow();
  });
});

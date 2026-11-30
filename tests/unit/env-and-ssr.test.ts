import { describe, expect, it } from "vitest";
import { getPublicEnv, getServerEnv } from "@/lib/env";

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

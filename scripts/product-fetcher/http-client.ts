import { TtlCache } from "./cache";
import {
  isPathAllowedByRobots,
  parseRobotsTxt,
  type RobotsPolicy,
} from "./robots";

export class RobotsDisallowedError extends Error {
  constructor(url: string) {
    super(`Blocked by robots.txt policy for URL: ${url}`);
    this.name = "RobotsDisallowedError";
  }
}

export interface HttpClientConfig {
  userAgent: string;
  timeoutMs: number;
  maxRetries: number;
  minRequestIntervalMs: number;
  respectRobotsTxt: boolean;
  fetchImpl?: typeof fetch;
}

const robotsCache = new TtlCache<RobotsPolicy>(60 * 60 * 1000);
const lastDomainRequestAt = new Map<string, number>();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status <= 599);
}

export class CompliantHttpClient {
  private readonly config: HttpClientConfig;
  private readonly fetchFn: typeof fetch;

  constructor(config: HttpClientConfig) {
    this.config = config;
    this.fetchFn = config.fetchImpl ?? fetch;
  }

  private async enforceRateLimit(host: string, minIntervalMs: number): Promise<void> {
    const now = Date.now();
    const lastAt = lastDomainRequestAt.get(host) ?? 0;
    const elapsed = now - lastAt;
    if (elapsed < minIntervalMs) {
      await sleep(minIntervalMs - elapsed);
    }
    lastDomainRequestAt.set(host, Date.now());
  }

  async getRobotsPolicy(targetUrl: URL): Promise<RobotsPolicy> {
    const origin = targetUrl.origin;
    const cached = robotsCache.get(origin);
    if (cached) return cached;

    try {
      const robotsUrl = `${origin}/robots.txt`;
      const response = await this.fetchFn(robotsUrl, {
        headers: { "User-Agent": this.config.userAgent },
        signal: AbortSignal.timeout(Math.min(this.config.timeoutMs, 5000)),
      });

      if (!response.ok) {
        const allowPolicy: RobotsPolicy = {
          allowAll: true,
          crawlDelayMs: null,
          rules: [],
        };
        robotsCache.set(origin, allowPolicy);
        return allowPolicy;
      }

      const text = await response.text();
      const parsed = parseRobotsTxt(text, this.config.userAgent);
      robotsCache.set(origin, parsed);
      return parsed;
    } catch {
      return { allowAll: true, crawlDelayMs: null, rules: [] };
    }
  }

  async fetchWithRetry(
    rawUrl: string,
    acceptHeader: string = "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
  ): Promise<Response> {
    const parsedUrl = new URL(rawUrl);

    let effectiveMinInterval = this.config.minRequestIntervalMs;
    if (this.config.respectRobotsTxt) {
      const policy = await this.getRobotsPolicy(parsedUrl);
      const pathWithQuery = `${parsedUrl.pathname}${parsedUrl.search}`;
      if (!isPathAllowedByRobots(pathWithQuery, policy)) {
        throw new RobotsDisallowedError(rawUrl);
      }
      if (policy.crawlDelayMs !== null) {
        effectiveMinInterval = Math.max(effectiveMinInterval, policy.crawlDelayMs);
      }
    }

    let lastError: unknown;
    for (let attempt = 0; attempt <= this.config.maxRetries; attempt++) {
      await this.enforceRateLimit(parsedUrl.host, effectiveMinInterval);

      try {
        const response = await this.fetchFn(rawUrl, {
          method: "GET",
          redirect: "follow",
          headers: {
            "User-Agent": this.config.userAgent,
            Accept: acceptHeader,
            "Accept-Language": "en-US,en;q=0.9",
          },
          signal: AbortSignal.timeout(this.config.timeoutMs),
        });

        if (!isRetryableStatus(response.status) || attempt === this.config.maxRetries) {
          return response;
        }

        const retryAfter = response.headers.get("retry-after");
        const retryAfterMs = retryAfter && !Number.isNaN(Number(retryAfter))
          ? Number(retryAfter) * 1000
          : null;
        const backoffMs =
          retryAfterMs ?? Math.min(8000, 400 * 2 ** attempt + Math.random() * 150);
        await sleep(backoffMs);
      } catch (error) {
        lastError = error;
        if (attempt === this.config.maxRetries) {
          throw error;
        }
        const backoffMs = Math.min(8000, 400 * 2 ** attempt + Math.random() * 150);
        await sleep(backoffMs);
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error(`Failed to fetch ${rawUrl}`);
  }
}

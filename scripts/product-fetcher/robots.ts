export interface RobotsPolicy {
  allowAll: boolean;
  crawlDelayMs: number | null;
  rules: Array<{ allow: boolean; pattern: string }>;
}

/**
 * Parses a robots.txt file for the given User-Agent (or "*" fallback).
 */
export function parseRobotsTxt(content: string, userAgent: string): RobotsPolicy {
  const lines = content.split(/\r?\n/);
  const agentToken = userAgent.toLowerCase().split("/")[0]?.trim() || "*";

  type Group = {
    agents: string[];
    rules: Array<{ allow: boolean; pattern: string }>;
    crawlDelayMs: number | null;
  };

  const groups: Group[] = [];
  let current: Group | null = null;
  let seenRuleInCurrent = false;

  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;

    const colonIndex = line.indexOf(":");
    if (colonIndex === -1) continue;

    const directive = line.slice(0, colonIndex).trim().toLowerCase();
    const value = line.slice(colonIndex + 1).trim();

    if (directive === "user-agent") {
      if (!current || seenRuleInCurrent) {
        current = { agents: [], rules: [], crawlDelayMs: null };
        groups.push(current);
        seenRuleInCurrent = false;
      }
      current.agents.push(value.toLowerCase());
    } else if (current) {
      seenRuleInCurrent = true;
      if (directive === "disallow" && value) {
        current.rules.push({ allow: false, pattern: value });
      } else if (directive === "allow" && value) {
        current.rules.push({ allow: true, pattern: value });
      } else if (directive === "crawl-delay") {
        const seconds = Number(value);
        if (Number.isFinite(seconds) && seconds >= 0) {
          current.crawlDelayMs = Math.round(seconds * 1000);
        }
      }
    }
  }

  const matchedGroups = groups.filter((g) =>
    g.agents.some((a) => a === agentToken || userAgent.toLowerCase().includes(a)),
  );
  const effectiveGroups =
    matchedGroups.length > 0
      ? matchedGroups
      : groups.filter((g) => g.agents.includes("*"));

  if (effectiveGroups.length === 0) {
    return { allowAll: true, crawlDelayMs: null, rules: [] };
  }

  const rules = effectiveGroups.flatMap((g) => g.rules);
  const crawlDelays = effectiveGroups
    .map((g) => g.crawlDelayMs)
    .filter((d): d is number => d !== null);

  return {
    allowAll: false,
    crawlDelayMs: crawlDelays.length > 0 ? Math.max(...crawlDelays) : null,
    rules,
  };
}

function matchesRobotsPattern(pathWithQuery: string, pattern: string): boolean {
  const anchoredEnd = pattern.endsWith("$");
  const raw = anchoredEnd ? pattern.slice(0, -1) : pattern;
  const escaped = raw
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*");
  const regex = new RegExp(`^${escaped}${anchoredEnd ? "$" : ""}`);
  return regex.test(pathWithQuery);
}

export function isPathAllowedByRobots(
  pathWithQuery: string,
  policy: RobotsPolicy,
): boolean {
  if (policy.allowAll || policy.rules.length === 0) return true;

  // Longest matching pattern wins; ties favor Allow per RFC 9309.
  let bestMatch: { allow: boolean; length: number } | null = null;
  for (const rule of policy.rules) {
    if (!matchesRobotsPattern(pathWithQuery, rule.pattern)) continue;
    const len = rule.pattern.length;
    if (
      !bestMatch ||
      len > bestMatch.length ||
      (len === bestMatch.length && rule.allow)
    ) {
      bestMatch = { allow: rule.allow, length: len };
    }
  }

  return bestMatch ? bestMatch.allow : true;
}

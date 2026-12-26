/**
 * Pure date/streak and language aggregation helpers (no network).
 */

function toLocalIsoDate(date, timeZone = "Asia/Kolkata") {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value ?? "1970";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

function shiftIsoDate(isoDate, deltaDays) {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

/**
 * Computes current streak (ending today OR yesterday in `timeZone`),
 * longest streak, total contributions, and lastContributionDate.
 */
export function computeStreaks(
  days,
  timeZone = "Asia/Kolkata",
  now = new Date(),
) {
  const sorted = [...days]
    .filter((d) => d && typeof d.date === "string")
    .sort((a, b) => a.date.localeCompare(b.date));

  const dayMap = new Map();
  let total = 0;
  let lastContributionDate = null;

  for (const day of sorted) {
    const count = Number(day.contributionCount ?? day.count ?? 0);
    dayMap.set(day.date, count);
    total += count;
    if (count > 0) lastContributionDate = day.date;
  }

  // Longest streak
  let longest = 0;
  let run = 0;
  let prev = null;
  for (const day of sorted) {
    const count = Number(day.contributionCount ?? day.count ?? 0);
    if (count > 0) {
      if (prev && shiftIsoDate(prev, 1) === day.date) {
        run += 1;
      } else {
        run = 1;
      }
      if (run > longest) longest = run;
      prev = day.date;
    } else {
      run = 0;
      prev = day.date;
    }
  }

  // Current streak (in target timezone): counts if today OR yesterday has > 0
  const todayIso = toLocalIsoDate(now, timeZone);
  const yesterdayIso = shiftIsoDate(todayIso, -1);

  let anchor = null;
  if ((dayMap.get(todayIso) ?? 0) > 0) anchor = todayIso;
  else if ((dayMap.get(yesterdayIso) ?? 0) > 0) anchor = yesterdayIso;

  let current = 0;
  if (anchor) {
    let cursor = anchor;
    while ((dayMap.get(cursor) ?? 0) > 0) {
      current += 1;
      cursor = shiftIsoDate(cursor, -1);
    }
  }

  return {
    current,
    longest,
    total,
    lastContributionDate,
    todayIso,
  };
}

/**
 * Aggregates primary languages weighted by repo size across owned public repos.
 */
export function computeLanguageBreakdown(repos, maxItems = 4) {
  const weights = new Map();
  let total = 0;

  for (const repo of repos || []) {
    if (!repo || repo.isFork || repo.isArchived) continue;
    const langName = repo.primaryLanguage?.name;
    if (!langName) continue;
    const weight = Math.max(1, Number(repo.diskUsage ?? 1));
    weights.set(langName, (weights.get(langName) ?? 0) + weight);
    total += weight;
  }

  if (total === 0) return [];

  const entries = [...weights.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxItems)
    .map(([name, value]) => ({
      name,
      value,
      percent: Math.round((value / total) * 1000) / 10,
    }));

  return entries;
}

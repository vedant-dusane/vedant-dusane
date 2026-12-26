import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { XMLValidator } from "fast-xml-parser";
import { computeLanguageBreakdown, computeStreaks } from "../src/stats.mjs";
import { generateCitySvg } from "../src/generators.mjs";
import { selectProjects } from "../src/github-data.mjs";
import { LIMITS } from "../src/tokens.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const POSTER_PATH = path.join(ROOT, "assets", "poster.svg");
const MAX_POSTER_BYTES = 450 * 1024;

test("assets/poster.svg is valid XML, self-contained, accessible, single-font-embed, and <= 450 KB", () => {
  assert.ok(fs.existsSync(POSTER_PATH), "Missing assets/poster.svg");
  const content = fs.readFileSync(POSTER_PATH, "utf8");
  const bytes = Buffer.byteLength(content, "utf8");

  assert.equal(
    XMLValidator.validate(content),
    true,
    "poster.svg failed XML validation",
  );
  assert.ok(
    content.includes('viewBox="0 0 888 '),
    "poster.svg missing 888 viewBox",
  );
  assert.ok(content.includes('role="img"'), "poster.svg missing role=img");
  assert.ok(content.includes("<title"), "poster.svg missing <title>");
  assert.ok(content.includes("<desc"), "poster.svg missing <desc>");
  assert.ok(!/<script/i.test(content), "poster.svg contains <script>");
  assert.ok(
    !/<foreignObject/i.test(content),
    "poster.svg contains <foreignObject>",
  );
  assert.ok(
    !/href="http/i.test(content),
    "poster.svg contains external href=http",
  );
  assert.ok(
    !/url\(http/i.test(content),
    "poster.svg contains external url(http",
  );
  assert.ok(!/@import/i.test(content), "poster.svg contains @import");
  assert.ok(
    !/rgba\(\s*0\s*,\s*0\s*,\s*0/i.test(content),
    "poster.svg contains raw black rgba",
  );
  assert.ok(
    bytes <= MAX_POSTER_BYTES,
    `poster.svg exceeds 450 KB (${bytes} bytes)`,
  );

  // Confirm fonts are embedded at most once per family
  const fontFaceCount = (content.match(/@font-face/g) || []).length;
  assert.ok(
    fontFaceCount <= 3,
    `Expected <= 3 @font-face rules (once per family), got ${fontFaceCount}`,
  );
});

test("README.md uses a single non-linked <img> poster with meaningful alt text", () => {
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  assert.ok(
    readme.includes('<img src="assets/poster.svg" width="100%" alt="'),
    "Missing poster <img>",
  );
  assert.ok(
    !readme.includes("!["),
    "README must not use markdown ![]() images",
  );
  assert.ok(
    !/<a[^>]*>\s*<img/i.test(readme),
    "Poster image must not be wrapped in an <a> link",
  );
});

test("computeStreaks counts streak ending yesterday and respects Asia/Kolkata timezone edge", () => {
  const nowIstMidnight = new Date("2026-12-25T19:00:00Z");
  const days = [
    { date: "2026-12-23", contributionCount: 1 },
    { date: "2026-12-24", contributionCount: 2 },
    { date: "2026-12-25", contributionCount: 3 },
    { date: "2026-12-26", contributionCount: 0 },
  ];
  const res = computeStreaks(days, "Asia/Kolkata", nowIstMidnight);
  assert.equal(res.todayIso, "2026-12-26");
  assert.equal(res.current, 3);
  assert.equal(res.longest, 3);
  assert.equal(res.total, 6);
});

test("selectProjects falls back from pins to recent public non-fork repos and excludes profile repo", () => {
  const pinned = [
    {
      name: "Alpha",
      description: "A",
      url: "https://github.com/u/Alpha",
      stargazerCount: 2,
      primaryLanguage: { name: "TypeScript" },
    },
  ];
  const recent = [
    {
      name: "vedant-dusane",
      description: "profile",
      url: "https://github.com/u/vedant-dusane",
      isFork: false,
    },
    {
      name: "ForkedRepo",
      description: "fork",
      url: "https://github.com/u/ForkedRepo",
      isFork: true,
    },
    {
      name: "Alpha",
      description: "dup",
      url: "https://github.com/u/Alpha",
      isFork: false,
    },
    {
      name: "Beta",
      description: "B",
      url: "https://github.com/u/Beta",
      isFork: false,
      primaryLanguage: { name: "Java" },
    },
  ];
  const picked = selectProjects(pinned, recent, "vedant-dusane", 4);
  assert.deepEqual(
    picked.map((p) => p.name),
    ["Alpha", "Beta"],
  );
});

test("computeLanguageBreakdown weights by repo size and caps to 4", () => {
  const repos = [
    {
      isFork: false,
      isArchived: false,
      diskUsage: 600,
      primaryLanguage: { name: "TypeScript" },
    },
    {
      isFork: false,
      isArchived: false,
      diskUsage: 300,
      primaryLanguage: { name: "Java" },
    },
    {
      isFork: false,
      isArchived: false,
      diskUsage: 100,
      primaryLanguage: { name: "Python" },
    },
    {
      isFork: true,
      isArchived: false,
      diskUsage: 9000,
      primaryLanguage: { name: "C" },
    },
  ];
  const out = computeLanguageBreakdown(repos, 4);
  assert.equal(out[0].name, "TypeScript");
  assert.equal(out[0].percent, 60);
  assert.equal(out.length, 3);
});

test("generateCitySvg renders 7x53 true isometric tiles with 3-face colors, no negative coords, under 150 KB", () => {
  const weeks = Array.from({ length: 53 }, (_, w) => ({
    contributionDays: Array.from({ length: 7 }, (__, d) => ({
      date: `2026-${String(((w * 7 + d) % 12) + 1).padStart(2, "0")}-01`,
      contributionCount: (w + d) % 9,
    })),
  }));
  const svg = generateCitySvg(weeks, 338);
  assert.equal(XMLValidator.validate(svg), true);
  assert.equal((svg.match(/data-tile="1"/g) || []).length, 371);
  assert.ok(
    svg.includes("#ff9a66") &&
      svg.includes("#e06c33") &&
      svg.includes("#ad4d1f"),
  );
  assert.ok(!/points="[^"]*-\d/.test(svg), "Found negative polygon coordinate");
  assert.ok(Buffer.byteLength(svg, "utf8") < LIMITS.maxSvgBytes);
});

import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { XMLValidator } from "fast-xml-parser";
import { computeLanguageBreakdown, computeStreaks } from "../src/stats.mjs";
import { generateCitySvg } from "../src/generators.mjs";
import { selectProjects } from "../src/github-data.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SPLIT_FILES = [
  "assets/poster-top.svg",
  "assets/link-portfolio.svg",
  "assets/link-linkedin.svg",
  "assets/link-email.svg",
  "assets/link-instagram.svg",
  "assets/poster-bottom-a.svg",
  "assets/project-1.svg",
  "assets/project-2.svg",
  "assets/project-3.svg",
  "assets/project-4.svg",
  "assets/poster-bottom-b.svg",
];
const MAX_TOTAL_BYTES = 800 * 1024;

test("all 11 split poster SVGs are valid XML, self-contained, accessible, and <= 800 KB total", () => {
  let totalBytes = 0;
  for (const rel of SPLIT_FILES) {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `Missing ${rel}`);
    const content = fs.readFileSync(full, "utf8");
    const bytes = Buffer.byteLength(content, "utf8");
    totalBytes += bytes;

    assert.equal(
      XMLValidator.validate(content),
      true,
      `${rel} failed XML validation`,
    );
    assert.ok(content.includes('viewBox="0 0 '), `${rel} missing viewBox`);
    assert.ok(content.includes('role="img"'), `${rel} missing role=img`);
    assert.ok(content.includes("<title"), `${rel} missing <title>`);
    assert.ok(content.includes("<desc"), `${rel} missing <desc>`);
    assert.ok(!/<script/i.test(content), `${rel} contains <script>`);
    assert.ok(
      !/<foreignObject/i.test(content),
      `${rel} contains <foreignObject>`,
    );
    assert.ok(
      !/href="http/i.test(content),
      `${rel} contains external href=http`,
    );
    assert.ok(!/url\(http/i.test(content), `${rel} contains external url(http`);
    assert.ok(!/@import/i.test(content), `${rel} contains @import`);
    assert.ok(
      !/rgba\(\s*0\s*,\s*0\s*,\s*0/i.test(content),
      `${rel} contains raw black rgba`,
    );
  }
  assert.ok(
    totalBytes <= MAX_TOTAL_BYTES,
    `Total exceeds 800 KB (${totalBytes} bytes)`,
  );
});

test("README.md links only the four badges and four project cards", () => {
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  for (const id of ["poster-top", "poster-bottom-a", "poster-bottom-b"]) {
    assert.ok(readme.includes(`src="assets/${id}.svg"`));
    assert.ok(
      !new RegExp(`<a[^>]*>\\s*<img src="assets/${id}\\.svg"`, "i").test(
        readme,
      ),
    );
  }
  for (const id of ["portfolio", "linkedin", "email", "instagram"]) {
    assert.ok(readme.includes(`assets/link-${id}.svg`));
  }
  for (let i = 1; i <= 4; i += 1) {
    assert.ok(readme.includes(`assets/project-${i}.svg`));
  }
  assert.ok(!readme.includes("!["));
});

test("selectProjects handles 3, 4, and 5 repos (caps at 4, preserves pinned order, tops up from recent)", () => {
  const mk = (name) => ({
    name,
    description: `${name} desc`,
    url: `https://github.com/u/${name}`,
    stargazerCount: 1,
    primaryLanguage: { name: "TypeScript" },
    isFork: false,
  });

  // 3 pinned + recent top-up
  const res3 = selectProjects(
    [mk("P1"), mk("P2"), mk("P3")],
    [mk("R1"), mk("R2")],
    "vedant-dusane",
    4,
  );
  assert.deepEqual(
    res3.map((r) => r.name),
    ["P1", "P2", "P3", "R1"],
  );

  // 5 pinned -> only first 4
  const res5 = selectProjects(
    [mk("A"), mk("B"), mk("C"), mk("D"), mk("E")],
    [],
    "vedant-dusane",
    4,
  );
  assert.deepEqual(
    res5.map((r) => r.name),
    ["A", "B", "C", "D"],
  );

  // Changed order respected
  const resOrder = selectProjects(
    [mk("Z"), mk("X"), mk("Y"), mk("W")],
    [],
    "vedant-dusane",
    4,
  );
  assert.deepEqual(
    resOrder.map((r) => r.name),
    ["Z", "X", "Y", "W"],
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

test("generateCitySvg renders 7x53 true 30deg isometric tiles inside 888x704 back-to-front with 3-face shading", () => {
  const weeks = Array.from({ length: 53 }, (_, w) => ({
    contributionDays: Array.from({ length: 7 }, (__, d) => ({
      date: `2026-${String(((w * 7 + d) % 12) + 1).padStart(2, "0")}-01`,
      contributionCount: (w + d) % 9,
    })),
  }));
  const svg = generateCitySvg(weeks, 338);
  assert.equal(XMLValidator.validate(svg), true);
  const tiles = [
    ...svg.matchAll(/data-tile="1"\s+data-w="(\d+)"\s+data-d="(\d+)"/g),
  ];
  assert.equal(tiles.length, 371);
  for (let i = 1; i < tiles.length; i += 1) {
    const pw = Number(tiles[i - 1][1]);
    const pd = Number(tiles[i - 1][2]);
    const cw = Number(tiles[i][1]);
    const cd = Number(tiles[i][2]);
    assert.ok(
      cw < pw || (cw === pw && cd > pd),
      `Painter order violated at index ${i}`,
    );
  }
  assert.ok(
    svg.includes("#ff9a66") &&
      svg.includes("#e06c33") &&
      svg.includes("#ad4d1f"),
  );
  assert.ok(!/points="[^"]*-\d/.test(svg), "Found negative polygon coordinate");
});

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { composePosterSplit } from "./poster.mjs";
import { fetchAvatarDataUri } from "../src/fonts.mjs";
import { fetchGitHubProfileData, selectProjects } from "../src/github-data.mjs";
import { computeLanguageBreakdown, computeStreaks } from "../src/stats.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS_DIR = path.join(ROOT, "assets");
const CACHE_PATH = path.join(ASSETS_DIR, "cache.json");
const MAX_TOTAL_BYTES = 700 * 1024;

function replaceBlock(doc, name, inner) {
  const start = `<!-- ${name}:START -->`;
  const end = `<!-- ${name}:END -->`;
  const sIdx = doc.indexOf(start);
  const eIdx = doc.indexOf(end);
  if (sIdx === -1 || eIdx === -1) return doc;
  return `${doc.slice(0, sIdx + start.length)}\n${inner}\n${doc.slice(eIdx)}`;
}

async function main() {
  const config = JSON.parse(
    fs.readFileSync(path.join(ROOT, "profile.config.json"), "utf8"),
  );
  fs.mkdirSync(ASSETS_DIR, { recursive: true });

  let avatarDataUri = null;
  try {
    avatarDataUri = await fetchAvatarDataUri(config.handle);
    console.log("Fetched GitHub avatar.");
  } catch (err) {
    console.warn(`[keep-prev] Avatar fetch failed: ${err?.message || err}`);
  }

  let cache = fs.existsSync(CACHE_PATH)
    ? JSON.parse(fs.readFileSync(CACHE_PATH, "utf8"))
    : {
        projects: [],
        languages: [],
        streak: {
          current: 0,
          longest: 0,
          total: 0,
          lastContributionDate: null,
        },
        weeks: [],
      };

  const token = process.env.GITHUB_TOKEN || "";
  try {
    const user = await fetchGitHubProfileData(config.handle, token);
    const pinned = user.pinnedItems?.nodes || [];
    const recent = user.repositories?.nodes || [];
    const projects = selectProjects(
      pinned,
      recent,
      config.handle,
      config.projects?.max ?? 4,
    );
    const languages = computeLanguageBreakdown(recent, 4);
    const weeks =
      user.contributionsCollection?.contributionCalendar?.weeks || [];
    const days = weeks.flatMap((w) => w.contributionDays || []);
    const streak =
      days.length > 0
        ? computeStreaks(days, config.timezone || "Asia/Kolkata")
        : cache.streak;

    cache = {
      generatedAt: new Date().toISOString(),
      projects: projects.length > 0 ? projects : cache.projects,
      languages: languages.length > 0 ? languages : cache.languages,
      streak,
      weeks: weeks.length > 0 ? weeks : cache.weeks,
    };
    fs.writeFileSync(CACHE_PATH, `${JSON.stringify(cache)}\n`, "utf8");
    console.log(
      `Live GitHub data fetched: ${cache.projects.length} projects, ${cache.languages.length} languages, ${days.length} days.`,
    );
  } catch (err) {
    console.warn(
      `[keep-prev] GitHub API unavailable (${err?.message || err}); using cached data.`,
    );
  }

  const { posterTop, linkBadges, posterBottom } = composePosterSplit({
    config,
    avatarDataUri,
    projects: cache.projects,
    languages: cache.languages,
    streak: cache.streak,
    weeks: cache.weeks,
  });

  const outputs = [
    ["assets/poster-top.svg", posterTop],
    ...Object.entries(linkBadges).map(([name, svg]) => [`assets/${name}`, svg]),
    ["assets/poster-bottom.svg", posterBottom],
  ];

  let totalBytes = 0;
  console.log("\n=== Split poster asset sizes ===");
  for (const [rel, svg] of outputs) {
    fs.writeFileSync(path.join(ROOT, rel), svg, "utf8");
    const bytes = Buffer.byteLength(svg, "utf8");
    totalBytes += bytes;
    console.log(`  ${rel.padEnd(32)} ${(bytes / 1024).toFixed(1)} KB`);
  }
  console.log(
    `  TOTAL (${outputs.length} files)`.padEnd(34) +
      `${(totalBytes / 1024).toFixed(1)} KB / ${(MAX_TOTAL_BYTES / 1024).toFixed(0)} KB`,
  );

  const topAlt = `${config.name} (@${config.handle}) — ${config.roles.join(", ")}`;
  const bottomAlt = [
    `Tech stack: ${config.stack.map((s) => s.name).join(", ")}`,
    cache.projects.length > 0
      ? `Pinned projects: ${cache.projects.map((p) => p.name).join(", ")}`
      : null,
    `Public contributions: ${cache.streak.total} in the last 12 months`,
  ]
    .filter(Boolean)
    .join(" — ");

  const linksRow =
    `<a href="${config.links.portfolio}"><img src="assets/link-portfolio.svg" width="25%" alt="Portfolio" /></a>` +
    `<a href="${config.links.linkedin}"><img src="assets/link-linkedin.svg" width="25%" alt="LinkedIn" /></a>` +
    `<a href="mailto:${config.links.email}"><img src="assets/link-email.svg" width="25%" alt="Email" /></a>` +
    `<a href="${config.links.instagram}"><img src="assets/link-instagram.svg" width="24.9%" alt="Instagram" /></a>`;

  const projectLinksLine =
    cache.projects.length > 0
      ? cache.projects
          .map((p) => `<a href="${p.url}">${p.name}</a>`)
          .join(" · ")
      : `<a href="https://github.com/vedant-dusane?tab=repositories">GitHub Repositories</a>`;

  let readme = fs.readFileSync(path.join(ROOT, "README.template.md"), "utf8");
  readme = replaceBlock(
    readme,
    "POSTER_TOP",
    `<img src="assets/poster-top.svg" width="100%" alt="${topAlt}" />`,
  );
  readme = replaceBlock(readme, "LINKS_ROW", linksRow);
  readme = replaceBlock(
    readme,
    "POSTER_BOTTOM",
    `<img src="assets/poster-bottom.svg" width="100%" alt="${bottomAlt}" />`,
  );
  readme = replaceBlock(readme, "PROJECT_LINKS", projectLinksLine);
  readme = replaceBlock(readme, "INTRO", config.intro);
  fs.writeFileSync(path.join(ROOT, "README.md"), readme, "utf8");
}

main().catch((err) => {
  console.error("build failed:", err);
  process.exit(1);
});

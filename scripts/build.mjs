import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  generateBadgeSvg,
  generateBannerSvg,
  generateCitySvg,
  generateLanguagesSvg,
  generateProjectCardSvg,
  generateRolesSvg,
  generateStackSvg,
  generateStreakSvg,
  generateTerminalSvg,
} from "../src/generators.mjs";
import { fetchAvatarDataUri } from "../src/fonts.mjs";
import { fetchGitHubProfileData, selectProjects } from "../src/github-data.mjs";
import { computeLanguageBreakdown, computeStreaks } from "../src/stats.mjs";
import { LIMITS } from "../src/tokens.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS_DIR = path.join(ROOT, "assets");
const PROJECTS_DIR = path.join(ASSETS_DIR, "projects");

function writeAsset(relPath, content) {
  const full = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
  return Buffer.byteLength(content, "utf8");
}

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
  fs.mkdirSync(PROJECTS_DIR, { recursive: true });

  // 1. Fetch avatar (keep previous banner if unavailable)
  let avatarDataUri = null;
  try {
    avatarDataUri = await fetchAvatarDataUri(config.handle);
    console.log("Fetched GitHub avatar.");
  } catch (err) {
    console.warn(`[keep-prev] Avatar fetch failed: ${err?.message || err}`);
  }

  // 2. Always regenerate static config-driven SVGs
  const sizes = [];
  sizes.push([
    "assets/banner.svg",
    writeAsset("assets/banner.svg", generateBannerSvg(config, avatarDataUri)),
  ]);
  sizes.push([
    "assets/roles.svg",
    writeAsset("assets/roles.svg", generateRolesSvg(config)),
  ]);
  sizes.push([
    "assets/terminal.svg",
    writeAsset("assets/terminal.svg", generateTerminalSvg(config)),
  ]);
  sizes.push([
    "assets/stack.svg",
    writeAsset("assets/stack.svg", generateStackSvg(config)),
  ]);
  sizes.push([
    "assets/badge-portfolio.svg",
    writeAsset(
      "assets/badge-portfolio.svg",
      generateBadgeSvg("Portfolio", "primary"),
    ),
  ]);
  sizes.push([
    "assets/badge-linkedin.svg",
    writeAsset(
      "assets/badge-linkedin.svg",
      generateBadgeSvg("LinkedIn", "dark"),
    ),
  ]);
  sizes.push([
    "assets/badge-email.svg",
    writeAsset("assets/badge-email.svg", generateBadgeSvg("Email", "dark")),
  ]);
  sizes.push([
    "assets/badge-instagram.svg",
    writeAsset(
      "assets/badge-instagram.svg",
      generateBadgeSvg("Instagram", "dark"),
    ),
  ]);

  // 3. Fetch live GitHub data (keep previous live SVGs if token missing or API fails)
  const token = process.env.GITHUB_TOKEN || "";
  let projects = [];
  let liveOk = false;

  try {
    const user = await fetchGitHubProfileData(config.handle, token);
    const pinned = user.pinnedItems?.nodes || [];
    const recent = user.repositories?.nodes || [];
    projects = selectProjects(
      pinned,
      recent,
      config.handle,
      config.projects?.max ?? 4,
    );

    if (projects.length > 0) {
      for (let i = 0; i < projects.length; i += 1) {
        const p = projects[i];
        const rel = `assets/projects/${p.name.toLowerCase().replace(/[^a-z0-9-]+/g, "-")}.svg`;
        sizes.push([rel, writeAsset(rel, generateProjectCardSvg(p, i === 0))]);
      }
    }

    const languages = computeLanguageBreakdown(recent, 4);
    if (languages.length > 0) {
      sizes.push([
        "assets/languages.svg",
        writeAsset("assets/languages.svg", generateLanguagesSvg(languages)),
      ]);
    }

    const weeks =
      user.contributionsCollection?.contributionCalendar?.weeks || [];
    const days = weeks.flatMap((w) => w.contributionDays || []);
    if (days.length > 0) {
      const streak = computeStreaks(days, config.timezone || "Asia/Kolkata");
      sizes.push([
        "assets/streak.svg",
        writeAsset("assets/streak.svg", generateStreakSvg(streak)),
      ]);
      sizes.push([
        "assets/city.svg",
        writeAsset("assets/city.svg", generateCitySvg(weeks, streak.total)),
      ]);
    }
    liveOk = true;
    console.log(
      `Live GitHub data fetched: ${projects.length} projects, ${languages.length} languages, ${days.length} days.`,
    );
  } catch (err) {
    console.warn(
      `[keep-prev] GitHub API unavailable (${err?.message || err}); preserving previous live SVGs if present.`,
    );
  }

  // Ensure placeholders exist on very first run without token
  if (!liveOk && !fs.existsSync(path.join(ASSETS_DIR, "languages.svg"))) {
    sizes.push([
      "assets/languages.svg",
      writeAsset(
        "assets/languages.svg",
        generateLanguagesSvg([{ name: "JavaScript", value: 1, percent: 100 }]),
      ),
    ]);
  }
  if (!liveOk && !fs.existsSync(path.join(ASSETS_DIR, "streak.svg"))) {
    sizes.push([
      "assets/streak.svg",
      writeAsset(
        "assets/streak.svg",
        generateStreakSvg({
          current: 0,
          longest: 0,
          total: 0,
          lastContributionDate: null,
        }),
      ),
    ]);
  }
  if (!liveOk && !fs.existsSync(path.join(ASSETS_DIR, "city.svg"))) {
    sizes.push([
      "assets/city.svg",
      writeAsset("assets/city.svg", generateCitySvg([], 0)),
    ]);
  }

  // 4. Render README.md from template
  let readme = fs.readFileSync(path.join(ROOT, "README.template.md"), "utf8");
  readme = replaceBlock(readme, "INTRO", config.intro);

  if (projects.length > 0) {
    const rows = [];
    for (let i = 0; i < projects.length; i += 2) {
      const cells = projects.slice(i, i + 2).map((p) => {
        const slug = p.name.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
        return `    <td width="50%"><a href="${p.url}"><img src="./assets/projects/${slug}.svg" alt="${p.name}: ${p.description}" width="100%" /></a></td>`;
      });
      rows.push(`  <tr>\n${cells.join("\n")}\n  </tr>`);
    }
    readme = replaceBlock(
      readme,
      "PROJECTS",
      `<table>\n${rows.join("\n")}\n</table>`,
    );
  } else {
    const existing = fs
      .readdirSync(PROJECTS_DIR)
      .filter((f) => f.endsWith(".svg"))
      .sort();
    if (existing.length > 0) {
      const rows = [];
      for (let i = 0; i < existing.length; i += 2) {
        const cells = existing.slice(i, i + 2).map((f) => {
          const name = f.replace(/\.svg$/, "");
          return `    <td width="50%"><a href="https://github.com/${config.handle}/${name}"><img src="./assets/projects/${f}" alt="${name}" width="100%" /></a></td>`;
        });
        rows.push(`  <tr>\n${cells.join("\n")}\n  </tr>`);
      }
      readme = replaceBlock(
        readme,
        "PROJECTS",
        `<table>\n${rows.join("\n")}\n</table>`,
      );
    }
  }

  fs.writeFileSync(path.join(ROOT, "README.md"), readme, "utf8");

  // 5. Report asset sizes
  let totalBytes = 0;
  console.log("\n=== Asset sizes ===");
  for (const [name, bytes] of sizes) {
    totalBytes += bytes;
    const flag = bytes > LIMITS.maxSvgBytes ? " [EXCEEDS 150KB]" : "";
    console.log(`  ${name.padEnd(36)} ${(bytes / 1024).toFixed(1)} KB${flag}`);
  }
  console.log(
    `  TOTAL (${sizes.length} files)`.padEnd(38) +
      `${(totalBytes / 1024).toFixed(1)} KB / ${(LIMITS.maxTotalBytes / 1024).toFixed(0)} KB`,
  );
}

main().catch((err) => {
  console.error("build failed:", err);
  process.exit(1);
});

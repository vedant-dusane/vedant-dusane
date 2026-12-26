import { COLORS, FONTS } from "../src/tokens.mjs";
import { buildFontFaceCss } from "../src/fonts.mjs";
import { escapeXml, svgShell } from "../src/svg-utils.mjs";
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

function extractSvgParts(svg) {
  const defsMatch = svg.match(/<defs>([\s\S]*?)<\/defs>/i);
  const styleMatch = svg.match(/<style>([\s\S]*?)<\/style>/i);
  const withoutHead = svg
    .replace(/^[\s\S]*?<\/style>/i, "")
    .replace(/<\/svg>\s*$/i, "");

  // Strip embedded @font-face (embedded once at poster root) & reduced-motion duplicate
  const cleanedStyle = (styleMatch?.[1] || "")
    .replace(/@font-face\s*\{[^}]*\}/gi, "")
    .replace(
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\}\s*\}/gi,
      "",
    )
    .replace(/text\s*\{\s*text-rendering:[^}]*\}/gi, "")
    .replace(/\.mono\s*\{[^}]*\}/gi, "")
    .trim();

  return {
    defs: (defsMatch?.[1] || "").trim(),
    styles: cleanedStyle,
    body: withoutHead.trim(),
  };
}

function sectionLabel(eyebrow, title, y) {
  return `<g transform="translate(24, ${y})">
    <text x="0" y="14" class="mono" font-family="${FONTS.mono}" font-size="11" font-weight="500" letter-spacing="0.16em" fill="${COLORS.accText}">${escapeXml(eyebrow)}</text>
    <text x="0" y="40" font-family="${FONTS.display}" font-size="24" font-weight="800" fill="${COLORS.text}">${escapeXml(title)}</text>
  </g>`;
}

export function composePosterSvg({
  config,
  avatarDataUri,
  projects = [],
  languages = [],
  streak = { current: 0, longest: 0, total: 0, lastContributionDate: null },
  weeks = [],
}) {
  const width = 888;
  const padX = 24;
  const innerW = width - padX * 2; // 840

  // Compute vertical layout (total height stays ~1820px, well under 2300)
  const yBanner = 20;
  const bannerScale = innerW / 960; // 0.875
  const hBanner = Math.round(340 * bannerScale); // 298

  const yRoles = yBanner + hBanner + 14;
  const hRoles = Math.round(48 * bannerScale); // 42

  const yBadges = yRoles + hRoles + 14;
  const hBadges = 40;

  const yTermLabel = yBadges + hBadges + 28;
  const yTerm = yTermLabel + 52;
  const hTerm = Math.round(226 * (innerW / 888)); // 214

  const yStackLabel = yTerm + hTerm + 28;
  const yStack = yStackLabel + 52;
  const hStack = Math.round(136 * (innerW / 888)); // 129

  const yProjLabel = yStack + hStack + 28;
  const yProj = yProjLabel + 52;
  const projRows = Math.max(1, Math.ceil(Math.min(projects.length, 4) / 2));
  const cardW = 412;
  const cardScale = cardW / 432;
  const cardH = Math.round(156 * cardScale); // 149
  const projBlockH =
    projects.length > 0 ? projRows * cardH + (projRows - 1) * 16 : 0;

  const yActLabel =
    (projects.length > 0 ? yProj + projBlockH : yProjLabel) + 28;
  const yAct = yActLabel + 52;
  const actH = Math.round(168 * cardScale); // 160

  const yCity = yAct + actH + 16;
  const hCity = Math.round(360 * (innerW / 888)); // 341

  const yFooter = yCity + hCity + 28;
  const totalHeight = yFooter + 38;

  // Build fragments
  const banner = extractSvgParts(generateBannerSvg(config, avatarDataUri));
  const roles = extractSvgParts(generateRolesSvg(config));
  const terminal = extractSvgParts(generateTerminalSvg(config));
  const stack = extractSvgParts(generateStackSvg(config));
  const langParts = extractSvgParts(
    generateLanguagesSvg(
      languages.length > 0
        ? languages
        : [{ name: "JavaScript", value: 1, percent: 100 }],
    ),
  );
  const streakParts = extractSvgParts(generateStreakSvg(streak));
  const cityParts = extractSvgParts(generateCitySvg(weeks, streak.total));

  const badgeConfigs = [
    ["Portfolio", "primary"],
    ["LinkedIn", "dark"],
    ["Email", "dark"],
    ["Instagram", "dark"],
  ];
  const badgeEls = badgeConfigs
    .map(([label, variant], idx) => {
      const b = extractSvgParts(generateBadgeSvg(label, variant));
      const bw = 198;
      const gap = 16;
      const x = padX + idx * (bw + gap);
      return `<g transform="translate(${x}, ${yBadges}) scale(${(bw / 180).toFixed(4)}, 1)">${b.body}</g>`;
    })
    .join("\n  ");

  const projectEls = projects
    .slice(0, 4)
    .map((p, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = padX + col * (cardW + 16);
      const y = yProj + row * (cardH + 16);
      const pSvg = extractSvgParts(generateProjectCardSvg(p, idx === 0));
      return `<g transform="translate(${x}, ${y}) scale(${cardScale.toFixed(4)})">${pSvg.body}</g>`;
    })
    .join("\n  ");

  const fontCss = buildFontFaceCss(["display", "sans", "mono"]);

  const defs = `
    <clipPath id="posterFrameClip">
      <rect x="0" y="0" width="${width}" height="${totalHeight}" rx="22" />
    </clipPath>
    ${banner.defs}
    ${langParts.defs}
  `;

  const styles = `
    ${fontCss}
    ${banner.styles}
    ${roles.styles}
    ${terminal.styles}
    ${cityParts.styles}
  `;

  const projectSection =
    projects.length > 0
      ? `${sectionLabel("03 / SELECTED WORK", "Pinned projects", yProjLabel)}\n  ${projectEls}`
      : "";

  const body = `
  <g clip-path="url(#posterFrameClip)">
    <rect x="0" y="0" width="${width}" height="${totalHeight}" fill="${COLORS.bg}" />

    <!-- Banner -->
    <g transform="translate(${padX}, ${yBanner}) scale(${bannerScale.toFixed(4)})">${banner.body}</g>

    <!-- Roles -->
    <g transform="translate(${padX}, ${yRoles}) scale(${bannerScale.toFixed(4)})">${roles.body}</g>

    <!-- Link badges (decorative) -->
    ${badgeEls}

    <!-- Terminal -->
    ${sectionLabel("01 / HELLO, WORLD", "Quick intro", yTermLabel)}
    <g transform="translate(${padX}, ${yTerm}) scale(${(innerW / 888).toFixed(4)})">${terminal.body}</g>

    <!-- Tech stack -->
    ${sectionLabel("02 / TECH STACK", "What I build with", yStackLabel)}
    <g transform="translate(${padX}, ${yStack}) scale(${(innerW / 888).toFixed(4)})">${stack.body}</g>

    <!-- Pinned projects -->
    ${projectSection}

    <!-- Activity -->
    ${sectionLabel("04 / ACTIVITY", "Languages, streak & city", yActLabel)}
    <g transform="translate(${padX}, ${yAct}) scale(${cardScale.toFixed(4)})">${langParts.body}</g>
    <g transform="translate(${padX + cardW + 16}, ${yAct}) scale(${cardScale.toFixed(4)})">${streakParts.body}</g>
    <g transform="translate(${padX}, ${yCity}) scale(${(innerW / 888).toFixed(4)})">${cityParts.body}</g>

    <!-- Footer -->
    <line x1="${padX}" y1="${yFooter}" x2="${width - padX}" y2="${yFooter}" stroke="${COLORS.borderSubtle}" stroke-width="1" />
    <text x="${width / 2}" y="${yFooter + 24}" text-anchor="middle" class="mono" font-family="${FONTS.mono}" font-size="11.5" font-weight="500" fill="${COLORS.muted}">Hand-built. · @${escapeXml(config.handle)}</text>
  </g>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${totalHeight - 1}" rx="22" fill="none" stroke="${COLORS.borderCard}" stroke-width="1" />
  `;

  return svgShell({
    width,
    height: totalHeight,
    title: `${config.name} — GitHub profile poster`,
    desc: `${config.name}. ${config.roles.join(", ")}. Stack: ${config.stack.map((s) => s.name).join(", ")}. Projects: ${projects.map((p) => p.name).join(", ")}.`,
    defs,
    styles,
    body,
  });
}

import { COLORS, FONTS } from "../src/tokens.mjs";
import { buildFontFaceCss } from "../src/fonts.mjs";
import { escapeXml, svgShell } from "../src/svg-utils.mjs";
import {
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

function makeLinkBadgeSvg(label, variant, sideBorder) {
  const width = 222;
  const height = 66; // +2px baseline pad
  const isPrimary = variant === "primary";
  const bg = isPrimary ? COLORS.acc : COLORS.card;
  const fg = isPrimary ? COLORS.accInk : COLORS.text;
  const stroke = isPrimary ? COLORS.accHi : COLORS.borderStrong;
  const fontCss = buildFontFaceCss(["mono"]);

  const leftLine =
    sideBorder === "left"
      ? `<line x1="0.5" y1="0" x2="0.5" y2="${height}" stroke="${COLORS.borderCard}" stroke-width="1" />`
      : "";
  const rightLine =
    sideBorder === "right"
      ? `<line x1="${width - 0.5}" y1="0" x2="${width - 0.5}" y2="${height}" stroke="${COLORS.borderCard}" stroke-width="1" />`
      : "";

  const pillX = sideBorder === "left" ? 24 : 8;
  const pillW = sideBorder === "left" || sideBorder === "right" ? 190 : 206;

  const body = `
    <rect x="0" y="0" width="${width}" height="${height}" fill="${COLORS.bg}" />
    ${leftLine}
    ${rightLine}
    <rect x="${pillX}" y="12" width="${pillW}" height="40" rx="20" fill="${bg}" stroke="${stroke}" stroke-width="1" />
    <text x="${pillX + pillW / 2}" y="37" text-anchor="middle" class="mono" font-family="${FONTS.mono}" font-size="12.5" font-weight="500" letter-spacing="0.08em" fill="${fg}">${escapeXml(label.toUpperCase())} ↗</text>
  `;

  return svgShell({
    width,
    height,
    title: label,
    desc: `Open ${label}`,
    styles: fontCss,
    body,
  });
}

function makeProjectSlotSvg(project, slotIndex, sideBorder) {
  const width = 444;
  const height = 166; // includes vertical spacing + 2px baseline pad
  const cardW = 412;
  const cardScale = cardW / 432;
  const x = sideBorder === "left" ? 24 : 8;
  const y = 6;
  const fontCss = buildFontFaceCss(["display"]);
  const inner = project
    ? extractSvgParts(generateProjectCardSvg(project, slotIndex === 0)).body
    : "";

  const leftLine =
    sideBorder === "left"
      ? `<line x1="0.5" y1="0" x2="0.5" y2="${height}" stroke="${COLORS.borderCard}" stroke-width="1" />`
      : "";
  const rightLine =
    sideBorder === "right"
      ? `<line x1="${width - 0.5}" y1="0" x2="${width - 0.5}" y2="${height}" stroke="${COLORS.borderCard}" stroke-width="1" />`
      : "";

  return svgShell({
    width,
    height,
    title: project ? project.name : `Project ${slotIndex + 1}`,
    desc: project ? project.description : "Repository slot",
    styles: fontCss,
    body: `
      <rect x="0" y="0" width="${width}" height="${height}" fill="${COLORS.bg}" />
      ${leftLine}
      ${rightLine}
      <g transform="translate(${x}, ${y}) scale(${cardScale.toFixed(4)})">${inner}</g>
    `,
  });
}

export function composePosterSplit({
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
  const bannerScale = innerW / 960;

  // ── 1. poster-top.svg (banner + roles, open bottom + 2px pad) ──
  const yBanner = 20;
  const hBanner = Math.round(340 * bannerScale); // 298
  const yRoles = yBanner + hBanner + 14;
  const hRoles = Math.round(48 * bannerScale); // 42
  const topHeight = yRoles + hRoles + 6;

  const banner = extractSvgParts(generateBannerSvg(config, avatarDataUri));
  const roles = extractSvgParts(generateRolesSvg(config));
  const topFontCss = buildFontFaceCss(["display", "mono"]);

  const topPath = `M 22 0.5 H ${width - 22} A 21.5 21.5 0 0 1 ${width - 0.5} 22 V ${topHeight} H 0.5 V 22 A 21.5 21.5 0 0 1 22 0.5 Z`;
  const topBorder = `M 0.5 ${topHeight} V 22 A 21.5 21.5 0 0 1 22 0.5 H ${width - 22} A 21.5 21.5 0 0 1 ${width - 0.5} 22 V ${topHeight}`;

  const posterTop = svgShell({
    width,
    height: topHeight,
    title: `${config.name} banner and roles`,
    desc: `${config.name} — ${config.roles.join(", ")}`,
    defs: `<clipPath id="topClip"><path d="${topPath}" /></clipPath>${banner.defs}`,
    styles: `${topFontCss}\n${banner.styles}\n${roles.styles}`,
    body: `
      <g clip-path="url(#topClip)">
        <rect x="0" y="0" width="${width}" height="${topHeight}" fill="${COLORS.bg}" />
        <g transform="translate(${padX}, ${yBanner}) scale(${bannerScale.toFixed(4)})">${banner.body}</g>
        <g transform="translate(${padX}, ${yRoles}) scale(${bannerScale.toFixed(4)})">${roles.body}</g>
      </g>
      <path d="${topBorder}" fill="none" stroke="${COLORS.borderCard}" stroke-width="1" />
    `,
  });

  // ── 2. four real clickable link badges ──
  const linkBadges = {
    "link-portfolio.svg": makeLinkBadgeSvg("Portfolio", "primary", "left"),
    "link-linkedin.svg": makeLinkBadgeSvg("LinkedIn", "dark", "none"),
    "link-email.svg": makeLinkBadgeSvg("Email", "dark", "none"),
    "link-instagram.svg": makeLinkBadgeSvg("Instagram", "dark", "right"),
  };

  // ── 3. poster-bottom-a.svg (terminal + stack + "03 / SELECTED WORK" heading) ──
  const yTermLabel = 24;
  const yTerm = yTermLabel + 52;
  const hTerm = Math.round(226 * (innerW / 888));

  const yStackLabel = yTerm + hTerm + 28;
  const yStack = yStackLabel + 52;
  const hStack = Math.round(136 * (innerW / 888));

  const yProjLabel = yStack + hStack + 28;
  const bottomAHeight = yProjLabel + 54;

  const terminal = extractSvgParts(generateTerminalSvg(config));
  const stack = extractSvgParts(generateStackSvg(config));
  const botAFontCss = buildFontFaceCss(["display", "sans", "mono"]);

  const posterBottomA = svgShell({
    width,
    height: bottomAHeight,
    title: `${config.name} — intro, stack, and selected work heading`,
    desc: `Stack: ${config.stack.map((s) => s.name).join(", ")}.`,
    styles: `${botAFontCss}\n${terminal.styles}`,
    body: `
      <rect x="0" y="0" width="${width}" height="${bottomAHeight}" fill="${COLORS.bg}" />
      <line x1="0.5" y1="0" x2="0.5" y2="${bottomAHeight}" stroke="${COLORS.borderCard}" stroke-width="1" />
      <line x1="${width - 0.5}" y1="0" x2="${width - 0.5}" y2="${bottomAHeight}" stroke="${COLORS.borderCard}" stroke-width="1" />
      ${sectionLabel("01 / HELLO, WORLD", "Quick intro", yTermLabel)}
      <g transform="translate(${padX}, ${yTerm}) scale(${(innerW / 888).toFixed(4)})">${terminal.body}</g>
      ${sectionLabel("02 / TECH STACK", "What I build with", yStackLabel)}
      <g transform="translate(${padX}, ${yStack}) scale(${(innerW / 888).toFixed(4)})">${stack.body}</g>
      ${sectionLabel("03 / SELECTED WORK", "Pinned projects", yProjLabel)}
    `,
  });

  // ── 4. four slot-based clickable project cards ──
  const projectCards = {};
  const visibleProjects = projects.slice(0, 4);
  for (let i = 0; i < visibleProjects.length; i += 1) {
    const side = i % 2 === 0 ? "left" : "right";
    projectCards[`project-${i + 1}.svg`] = makeProjectSlotSvg(
      visibleProjects[i],
      i,
      side,
    );
  }

  // ── 5. poster-bottom-b.svg (activity: languages + streak + big city + footer) ──
  const cardW = 412;
  const cardScale = cardW / 432;
  const yActLabel = 24;
  const yAct = yActLabel + 52;
  const actH = Math.round(168 * cardScale);
  const yCity = yAct + actH + 16;
  const hCity = Math.round(704 * (innerW / 888));
  const yFooter = yCity + hCity + 28;
  const bottomBHeight = yFooter + 42;

  const langParts = extractSvgParts(
    generateLanguagesSvg(
      languages.length > 0
        ? languages
        : [{ name: "JavaScript", value: 1, percent: 100 }],
    ),
  );
  const streakParts = extractSvgParts(generateStreakSvg(streak));
  const cityParts = extractSvgParts(generateCitySvg(weeks, streak.total));
  const botBFontCss = buildFontFaceCss(["display", "mono"]);

  const botPath = `M 0.5 0 H ${width - 0.5} V ${bottomBHeight - 22} A 21.5 21.5 0 0 1 ${width - 22} ${bottomBHeight - 0.5} H 22 A 21.5 21.5 0 0 1 0.5 ${bottomBHeight - 22} Z`;
  const botBorder = `M 0.5 0 V ${bottomBHeight - 22} A 21.5 21.5 0 0 0 22 ${bottomBHeight - 0.5} H ${width - 22} A 21.5 21.5 0 0 0 ${width - 0.5} ${bottomBHeight - 22} V 0`;

  const posterBottomB = svgShell({
    width,
    height: bottomBHeight,
    title: `${config.name} — activity, streak, and contribution city`,
    desc: `Public contributions: ${streak.total} in the last 12 months.`,
    defs: `<clipPath id="botBClip"><path d="${botPath}" /></clipPath>${langParts.defs}`,
    styles: `${botBFontCss}\n${cityParts.styles}`,
    body: `
      <g clip-path="url(#botBClip)">
        <rect x="0" y="0" width="${width}" height="${bottomBHeight}" fill="${COLORS.bg}" />
        ${sectionLabel("04 / ACTIVITY", "Languages, streak & city", yActLabel)}
        <g transform="translate(${padX}, ${yAct}) scale(${cardScale.toFixed(4)})">${langParts.body}</g>
        <g transform="translate(${padX + cardW + 16}, ${yAct}) scale(${cardScale.toFixed(4)})">${streakParts.body}</g>
        <g transform="translate(${padX}, ${yCity}) scale(${(innerW / 888).toFixed(4)})">${cityParts.body}</g>
        <line x1="${padX}" y1="${yFooter}" x2="${width - padX}" y2="${yFooter}" stroke="${COLORS.borderSubtle}" stroke-width="1" />
        <text x="${width / 2}" y="${yFooter + 24}" text-anchor="middle" class="mono" font-family="${FONTS.mono}" font-size="11.5" font-weight="500" fill="${COLORS.muted}">Hand-built. · @${escapeXml(config.handle)}</text>
      </g>
      <path d="${botBorder}" fill="none" stroke="${COLORS.borderCard}" stroke-width="1" />
    `,
  });

  return { posterTop, linkBadges, posterBottomA, projectCards, posterBottomB };
}

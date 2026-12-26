import { ACCENTS, COLORS, FONTS } from "./tokens.mjs";
import { buildFontFaceCss } from "./fonts.mjs";
import {
  easedLinearStops,
  easedRadialStops,
  escapeXml,
  svgShell,
  wrapText,
} from "./svg-utils.mjs";

function formatShortDate(isoDate) {
  if (!isoDate) return "none";
  const d = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

/**
 * 1. banner.svg (960x340)
 */
export function generateBannerSvg(config, avatarDataUri) {
  const fontCss = buildFontFaceCss(["display", "mono"]);
  const tiles = config.stack.slice(0, 12);

  const defs = `
    <radialGradient id="glowViolet" cx="50%" cy="50%" r="50%">
      ${easedRadialStops(COLORS.violetDeep, 0.92)}
    </radialGradient>
    <radialGradient id="glowOrange" cx="50%" cy="50%" r="50%">
      ${easedRadialStops(COLORS.acc, 0.45)}
    </radialGradient>
    <linearGradient id="gridMaskGrad" x1="0" y1="0" x2="0" y2="1">
      ${easedLinearStops(COLORS.text, COLORS.text, 0.9, 0)}
    </linearGradient>
    <mask id="gridMask">
      <rect x="0" y="0" width="960" height="340" fill="url(#gridMaskGrad)" />
    </mask>
    <pattern id="gridPat" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="${COLORS.text}" stroke-opacity="0.045" stroke-width="1" />
    </pattern>
    <clipPath id="cardClip">
      <rect x="0" y="0" width="960" height="340" rx="24" />
    </clipPath>
    <clipPath id="avatarClip">
      <circle cx="810" cy="116" r="64" />
    </clipPath>
    <path id="wavePath" d="M 28 286 C 170 218, 290 318, 460 270 C 620 226, 760 318, 932 254" fill="none" />
  `;

  const styles = `
    ${fontCss}
    .disp { font-family: ${FONTS.display}; font-weight: 800; letter-spacing: -0.045em; }
    .outline { fill: ${COLORS.bg}; stroke: ${COLORS.accHi}; stroke-width: 2.6; paint-order: stroke fill; }
    .eyebrow { font-family: ${FONTS.mono}; font-size: 11px; font-weight: 500; letter-spacing: 0.16em; fill: ${COLORS.accText}; }
    @keyframes tileDrift {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-5px); }
    }
    .tile-bob { animation: tileDrift 6s ease-in-out infinite; }
    @keyframes pulseDot {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.45; }
    }
    .dot-pulse { animation: pulseDot 2s ease-in-out infinite; }
  `;

  const waveTiles = tiles
    .map((tile, idx) => {
      const accent = ACCENTS[tile.accent] || ACCENTS.violet;
      const x = 44 + idx * 75;
      const waveOffsets = [10, -8, -18, -12, 4, 16, 12, -2, -16, -12, 4, -6];
      const y = 266 + (waveOffsets[idx] ?? 0);
      const delay = (idx * 0.35).toFixed(2);
      return `<g transform="translate(${x}, ${y})"><g class="tile-bob" style="animation-delay: ${delay}s">
        <rect x="0" y="0" width="42" height="42" rx="11" fill="${COLORS.card}" stroke="${accent.border}" stroke-width="1.2" />
        <text x="21" y="26" text-anchor="middle" font-family="${FONTS.mono}" font-size="13" font-weight="500" fill="${accent.fg}">${escapeXml(tile.id)}</text>
      </g></g>`;
    })
    .join("\n      ");

  const avatarEl = avatarDataUri
    ? `<image href="${avatarDataUri}" x="746" y="52" width="128" height="128" clip-path="url(#avatarClip)" preserveAspectRatio="xMidYMid slice" />`
    : `<circle cx="810" cy="116" r="64" fill="${COLORS.card2}" />
       <text x="810" y="128" text-anchor="middle" class="disp" font-size="38" fill="${COLORS.accHi}">VD</text>`;

  const openBadge = config.openToWork
    ? `<g transform="translate(730, 198)">
        <rect x="0" y="0" width="160" height="28" rx="14" fill="${COLORS.card}" stroke="${COLORS.mint}" stroke-opacity="0.45" stroke-width="1" />
        <circle class="dot-pulse" cx="16" cy="14" r="4" fill="${COLORS.mint}" />
        <text x="28" y="18" class="mono" font-family="${FONTS.mono}" font-size="10.5" font-weight="500" letter-spacing="0.12em" fill="${COLORS.mint}">OPEN TO WORK</text>
      </g>`
    : "";

  const body = `
    <g clip-path="url(#cardClip)">
      <rect x="0" y="0" width="960" height="340" fill="${COLORS.bg}" />
      <rect x="0" y="0" width="960" height="340" fill="url(#gridPat)" mask="url(#gridMask)" />
      <circle cx="140" cy="310" r="320" fill="url(#glowViolet)" />
      <circle cx="850" cy="40" r="240" fill="url(#glowOrange)" />

      <!-- Brand mark -->
      <g transform="translate(44, 30)">
        <rect x="0" y="0" width="34" height="34" rx="10" fill="${COLORS.acc}" />
        <text x="17" y="23" text-anchor="middle" class="disp" font-size="14" fill="${COLORS.accInk}">VD</text>
        <text x="46" y="22" class="mono" font-family="${FONTS.mono}" font-size="12" font-weight="500" fill="${COLORS.soft}">@${escapeXml(config.handle)}</text>
      </g>

      <!-- Huge display name -->
      <text x="44" y="148" class="disp" font-size="82" fill="${COLORS.text}">${escapeXml(config.firstName)}</text>
      <text x="44" y="218" class="disp outline" font-size="82">${escapeXml(config.lastName)}</text>

      <!-- Avatar & ring -->
      <circle cx="810" cy="116" r="69" fill="none" stroke="${COLORS.acc}" stroke-width="3" stroke-opacity="0.9" />
      ${avatarEl}
      ${openBadge}

      <!-- Dotted wave & riding stack tiles -->
      <use href="#wavePath" stroke="${COLORS.soft}" stroke-opacity="0.18" stroke-width="1.5" stroke-dasharray="4 6" />
      ${waveTiles}
    </g>
    <rect x="0.5" y="0.5" width="959" height="339" rx="24" fill="none" stroke="${COLORS.borderCard}" stroke-width="1" />
  `;

  return svgShell({
    width: 960,
    height: 340,
    title: `${config.name} banner`,
    desc: `${config.name} — ${config.roles.join(", ")}`,
    defs,
    styles,
    body,
  });
}

/**
 * 2. roles.svg (960x48) — cycling role line with blinking cursor
 */
export function generateRolesSvg(config) {
  const fontCss = buildFontFaceCss(["mono"]);
  const roles = config.roles.length ? config.roles : ["full-stack developer"];
  const dur = roles.length * 3.5;

  const styles = `
    ${fontCss}
    .role-text { font-family: ${FONTS.mono}; font-size: 15px; font-weight: 500; letter-spacing: 0.14em; fill: ${COLORS.accText}; text-transform: uppercase; }
    @keyframes roleFade {
      0%, 4% { opacity: 0; transform: translateY(4px); }
      10%, 28% { opacity: 1; transform: translateY(0px); }
      33%, 100% { opacity: 0; transform: translateY(-4px); }
    }
    @keyframes cursorBlink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    .cursor { animation: cursorBlink 1s steps(1) infinite; }
  `;

  const roleEls = roles
    .map((role, idx) => {
      const delay = (idx * 3.5).toFixed(1);
      return `<text class="role-text mono" x="480" y="30" text-anchor="middle" style="opacity:0; animation: roleFade ${dur}s ease-in-out ${delay}s infinite;">&gt; ${escapeXml(role)}</text>`;
    })
    .join("\n  ");

  const body = `
    <rect x="0.5" y="0.5" width="959" height="47" rx="14" fill="${COLORS.card}" stroke="${COLORS.borderCard}" stroke-width="1" />
    ${roleEls}
    <rect class="cursor" x="920" y="16" width="8" height="16" rx="2" fill="${COLORS.accHi}" />
  `;

  return svgShell({
    width: 960,
    height: 48,
    title: "Roles",
    desc: roles.join(" / "),
    styles,
    body,
  });
}

/**
 * 3. terminal.svg (888x220) — macOS-style prompt card
 */
export function generateTerminalSvg(config) {
  const fontCss = buildFontFaceCss(["mono"]);
  const stackLine = config.stack.map((s) => s.name).join(" · ");
  const stackLines = wrapText(stackLine, 92, 2);
  const statusLine = config.openToWork
    ? "status: open to internships, collaborations & engineering roles"
    : "status: building and learning";

  const styles = `
    ${fontCss}
    .prompt { font-family: ${FONTS.mono}; font-size: 13px; font-weight: 500; fill: ${COLORS.accHi}; }
    .out { font-family: ${FONTS.mono}; font-size: 12px; font-weight: 500; fill: ${COLORS.soft}; }
    .mint { font-family: ${FONTS.mono}; font-size: 12px; font-weight: 500; fill: ${COLORS.mint}; }
    @keyframes revealLine {
      0%, 6% { opacity: 0; }
      14%, 92% { opacity: 1; }
      100% { opacity: 0; }
    }
    @keyframes blink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    .l1 { animation: revealLine 12s ease-in-out 0s infinite; }
    .l2 { animation: revealLine 12s ease-in-out 1.4s infinite; }
    .l3 { animation: revealLine 12s ease-in-out 2.8s infinite; }
    .cur { animation: blink 1s steps(1) infinite; }
  `;

  const stackEls = stackLines
    .map(
      (line, idx) =>
        `<text x="28" y="${148 + idx * 17}" class="out mono">${escapeXml(line)}</text>`,
    )
    .join("\n      ");

  const statusY = stackLines.length > 1 ? 196 : 186;

  const body = `
    <rect x="0.5" y="0.5" width="887" height="225" rx="20" fill="${COLORS.card}" stroke="${COLORS.borderCard}" stroke-width="1" />
    <rect x="1" y="1" width="886" height="36" rx="19" fill="${COLORS.side}" />
    <circle cx="24" cy="19" r="5.5" fill="${COLORS.accHi}" fill-opacity="0.7" />
    <circle cx="42" cy="19" r="5.5" fill="${COLORS.muted}" fill-opacity="0.5" />
    <circle cx="60" cy="19" r="5.5" fill="${COLORS.mint}" fill-opacity="0.7" />
    <text x="444" y="23" text-anchor="middle" class="mono" font-family="${FONTS.mono}" font-size="11.5" font-weight="500" fill="${COLORS.muted}">${escapeXml(config.handle)} — bash</text>

    <g class="l1">
      <text x="28" y="72" class="prompt mono">$ whoami</text>
      <text x="28" y="94" class="out mono">${escapeXml(config.name)} — ${escapeXml(config.roles.join(" / "))}</text>
    </g>

    <g class="l2">
      <text x="28" y="126" class="prompt mono">$ cat stack.txt</text>
      ${stackEls}
    </g>

    <g class="l3">
      <text x="28" y="${statusY}" class="prompt mono">$ git status</text>
      <text x="134" y="${statusY}" class="mint mono">${escapeXml(statusLine)}</text>
      <rect class="cur" x="852" y="${statusY - 12}" width="7" height="14" rx="1.5" fill="${COLORS.accHi}" />
    </g>
  `;

  return svgShell({
    width: 888,
    height: 226,
    title: "Terminal introduction",
    desc: `Commands showing ${config.name}'s identity, stack, and status.`,
    styles,
    body,
  });
}

/**
 * 4. badges/<id>.svg (180x40) — compact Flame pill badge (no font embed to keep total tiny)
 */
export function generateBadgeSvg(label, variant = "dark") {
  const isPrimary = variant === "primary";
  const bg = isPrimary ? COLORS.acc : COLORS.card;
  const fg = isPrimary ? COLORS.accInk : COLORS.text;
  const stroke = isPrimary ? COLORS.accHi : COLORS.borderStrong;

  const body = `
    <rect x="0.5" y="0.5" width="179" height="39" rx="20" fill="${bg}" stroke="${stroke}" stroke-width="1" />
    <text x="90" y="25" text-anchor="middle" class="mono" font-family="${FONTS.mono}" font-size="12.5" font-weight="500" letter-spacing="0.08em" fill="${fg}">${escapeXml(label.toUpperCase())} ↗</text>
  `;

  return svgShell({
    width: 180,
    height: 40,
    title: label,
    desc: `Open ${label}`,
    body,
  });
}

/**
 * 5. stack.svg (888x136) — 12 tech tiles in 2 clean rows of 6
 */
export function generateStackSvg(config) {
  const tiles = config.stack.slice(0, 12);
  const cols = 6;
  const tileW = 136;
  const tileH = 54;
  const gap = 14;
  const startX = 0;

  const items = tiles
    .map((tile, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = startX + col * (tileW + gap);
      const y = row * (tileH + gap) + 6;
      const accent = ACCENTS[tile.accent] || ACCENTS.violet;
      return `<g transform="translate(${x}, ${y})">
        <title>${escapeXml(tile.name)}</title>
        <rect x="0" y="0" width="${tileW}" height="${tileH}" rx="16" fill="${COLORS.card}" stroke="${COLORS.borderCard}" stroke-width="1" />
        <rect x="10" y="10" width="34" height="34" rx="10" fill="${accent.bg}" stroke="${accent.border}" stroke-width="1" />
        <text x="27" y="32" text-anchor="middle" class="mono" font-family="${FONTS.mono}" font-size="13" font-weight="500" fill="${accent.fg}">${escapeXml(tile.id)}</text>
        <text x="54" y="32" font-family="${FONTS.sans}" font-size="13" font-weight="600" fill="${COLORS.text}">${escapeXml(tile.name)}</text>
      </g>`;
    })
    .join("\n    ");

  return svgShell({
    width: 888,
    height: 136,
    title: "Tech stack",
    desc: tiles.map((t) => t.name).join(", "),
    body: items,
  });
}

/**
 * 6. projects/<slug>.svg (432x156) — pinned project card
 */
export function generateProjectCardSvg(project, featured = false) {
  const lines = wrapText(project.description, 46, 2);
  const border = featured ? COLORS.acc : COLORS.borderCard;

  const badge = featured
    ? `<rect x="24" y="20" width="84" height="22" rx="11" fill="${COLORS.acc}" />
       <text x="66" y="35" text-anchor="middle" class="mono" font-family="${FONTS.mono}" font-size="10" font-weight="500" letter-spacing="0.12em" fill="${COLORS.accInk}">FEATURED</text>`
    : `<text x="24" y="35" class="mono" font-family="${FONTS.mono}" font-size="10.5" font-weight="500" letter-spacing="0.14em" fill="${COLORS.accText}">PROJECT</text>`;

  const descEls = lines
    .map(
      (line, idx) =>
        `<text x="24" y="${96 + idx * 18}" font-family="${FONTS.sans}" font-size="13" font-weight="500" fill="${COLORS.soft}">${escapeXml(line)}</text>`,
    )
    .join("\n    ");

  const body = `
    <rect x="0.5" y="0.5" width="431" height="155" rx="20" fill="${COLORS.card}" stroke="${border}" stroke-width="1" />
    ${badge}
    <text x="408" y="35" text-anchor="end" class="mono" font-family="${FONTS.mono}" font-size="12" font-weight="500" fill="${COLORS.muted}">★ ${escapeXml(project.stars)}</text>
    <text x="24" y="72" font-family="${FONTS.display}" font-size="24" font-weight="800" fill="${COLORS.text}">${escapeXml(project.name)}</text>
    ${descEls}
    <circle cx="30" cy="134" r="4.5" fill="${COLORS.violet}" />
    <text x="42" y="138" class="mono" font-family="${FONTS.mono}" font-size="11.5" font-weight="500" fill="${COLORS.muted}">${escapeXml(project.language)}</text>
    <text x="408" y="138" text-anchor="end" class="mono" font-family="${FONTS.mono}" font-size="11" font-weight="500" fill="${COLORS.accHi}">VIEW ↗</text>
  `;

  return svgShell({
    width: 432,
    height: 156,
    title: project.name,
    desc: project.description,
    body,
  });
}

/**
 * 7. languages.svg (432x168) — stacked bar of top 4 primary languages
 */
export function generateLanguagesSvg(languages) {
  const palette = [COLORS.acc, COLORS.violet, COLORS.mint, COLORS.accHi];
  const barW = 384;
  let offsetX = 24;

  const segments = languages
    .map((lang, idx) => {
      const segW = Math.max(8, Math.round((lang.percent / 100) * barW));
      const actualW =
        idx === languages.length - 1 ? Math.max(8, 24 + barW - offsetX) : segW;
      const el = `<rect x="${offsetX}" y="68" width="${actualW}" height="14" fill="${palette[idx % palette.length]}" />`;
      offsetX += actualW;
      return el;
    })
    .join("");

  const legend = languages
    .map((lang, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 24 + col * 196;
      const y = 112 + row * 28;
      return `<g transform="translate(${x}, ${y})">
        <circle cx="5" cy="-4" r="5" fill="${palette[idx % palette.length]}" />
        <text x="16" y="0" class="mono" font-family="${FONTS.mono}" font-size="12" font-weight="500" fill="${COLORS.text}">${escapeXml(lang.name)}</text>
        <text x="180" y="0" text-anchor="end" class="mono" font-family="${FONTS.mono}" font-size="12" font-weight="500" fill="${COLORS.muted}">${lang.percent.toFixed(1)}%</text>
      </g>`;
    })
    .join("\n    ");

  const defs = `<clipPath id="barClip"><rect x="24" y="68" width="${barW}" height="14" rx="7" /></clipPath>`;
  const body = `
    <rect x="0.5" y="0.5" width="431" height="167" rx="20" fill="${COLORS.card}" stroke="${COLORS.borderCard}" stroke-width="1" />
    <text x="24" y="34" class="mono" font-family="${FONTS.mono}" font-size="11" font-weight="500" letter-spacing="0.16em" fill="${COLORS.accText}">LANGUAGES</text>
    <text x="408" y="34" text-anchor="end" class="mono" font-family="${FONTS.mono}" font-size="11" font-weight="500" fill="${COLORS.muted}">BY REPO SIZE</text>
    <g clip-path="url(#barClip)">
      <rect x="24" y="68" width="${barW}" height="14" fill="${COLORS.card2}" />
      ${segments}
    </g>
    ${legend}
  `;

  return svgShell({
    width: 432,
    height: 168,
    title: "Languages breakdown",
    desc: languages.map((l) => `${l.name} ${l.percent}%`).join(", "),
    defs,
    body,
  });
}

/**
 * 8. streak.svg (432x168) — public contributions streak card
 */
export function generateStreakSvg(streak) {
  const fontCss = buildFontFaceCss(["mono"]);
  const styles = `${fontCss}`;

  const subLine =
    streak.current > 0
      ? "current streak active"
      : `last contribution ${formatShortDate(streak.lastContributionDate)}`;

  const body = `
    <rect x="0.5" y="0.5" width="431" height="167" rx="20" fill="${COLORS.card}" stroke="${COLORS.borderCard}" stroke-width="1" />
    <text x="24" y="34" class="mono" font-family="${FONTS.mono}" font-size="11" font-weight="500" letter-spacing="0.16em" fill="${COLORS.accText}">STREAK</text>
    <text x="408" y="34" text-anchor="end" class="mono" font-family="${FONTS.mono}" font-size="10.5" font-weight="500" fill="${COLORS.muted}">PUBLIC CONTRIBUTIONS</text>

    <g transform="translate(24, 92)">
      <text x="0" y="0" class="mono" font-family="${FONTS.mono}" font-size="38" font-weight="500" fill="${COLORS.text}">${streak.current}d</text>
      <text x="0" y="22" class="mono" font-family="${FONTS.mono}" font-size="11" font-weight="500" fill="${COLORS.muted}">CURRENT</text>
    </g>

    <line x1="154" y1="58" x2="154" y2="118" stroke="${COLORS.borderSubtle}" stroke-width="1" />

    <g transform="translate(178, 92)">
      <text x="0" y="0" class="mono" font-family="${FONTS.mono}" font-size="38" font-weight="500" fill="${COLORS.accHi}">${streak.longest}d</text>
      <text x="0" y="22" class="mono" font-family="${FONTS.mono}" font-size="11" font-weight="500" fill="${COLORS.muted}">LONGEST</text>
    </g>

    <line x1="304" y1="58" x2="304" y2="118" stroke="${COLORS.borderSubtle}" stroke-width="1" />

    <g transform="translate(328, 92)">
      <text x="0" y="0" class="mono" font-family="${FONTS.mono}" font-size="32" font-weight="500" fill="${COLORS.mint}">${streak.total}</text>
      <text x="0" y="22" class="mono" font-family="${FONTS.mono}" font-size="11" font-weight="500" fill="${COLORS.muted}">12 MONTHS</text>
    </g>

    <text x="24" y="146" class="mono" font-family="${FONTS.mono}" font-size="11.5" font-weight="500" fill="${COLORS.soft}">${escapeXml(subLine)}</text>
  `;

  return svgShell({
    width: 432,
    height: 168,
    title: "Contribution streak",
    desc: `Current ${streak.current} days, longest ${streak.longest} days, ${streak.total} public contributions in the last 12 months.`,
    styles,
    body,
  });
}

/**
 * 9. city.svg (888x260) — isometric contribution city built from 52 weeks
 */
export function generateCitySvg(weeks, totalContributions) {
  const palette = [
    COLORS.city0,
    COLORS.city1,
    COLORS.city2,
    COLORS.city3,
    COLORS.city4,
  ];
  const recentWeeks = (weeks || []).slice(-52);

  const iso = (w, d) => ({
    x: 444 + (w - 26) * 14.2 + (d - 3) * 11,
    y: 148 + (w - 26) * 0.1 + (d - 3) * 14.5,
  });

  const bars = [];
  for (let w = 0; w < recentWeeks.length; w += 1) {
    const days = recentWeeks[w]?.contributionDays || [];
    for (let d = 0; d < days.length; d += 1) {
      const count = Number(days[d]?.contributionCount ?? 0);
      const level =
        count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 10 ? 3 : 4;
      const h = count === 0 ? 5 : Math.min(48, 8 + count * 4.5);
      const { x, y } = iso(w, d);
      const color = palette[level];
      const topY = y - h;
      bars.push(
        `<g class="bar" style="animation-delay:${(w * 0.015).toFixed(3)}s">
          <rect x="${x.toFixed(1)}" y="${topY.toFixed(1)}" width="10" height="${h.toFixed(1)}" rx="2" fill="${color}" />
        </g>`,
      );
    }
  }

  const styles = `
    @keyframes riseIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .bar { animation: riseIn 0.8s ease-out both; }
  `;

  const body = `
    <rect x="0.5" y="0.5" width="887" height="259" rx="20" fill="${COLORS.card}" stroke="${COLORS.borderCard}" stroke-width="1" />
    <text x="28" y="34" class="mono" font-family="${FONTS.mono}" font-size="11" font-weight="500" letter-spacing="0.16em" fill="${COLORS.accText}">CONTRIBUTION CITY</text>
    <text x="860" y="34" text-anchor="end" class="mono" font-family="${FONTS.mono}" font-size="11.5" font-weight="500" fill="${COLORS.soft}">${totalContributions} PUBLIC CONTRIBUTIONS · LAST 52 WEEKS</text>
    ${bars.join("\n    ")}
    <text x="28" y="242" class="mono" font-family="${FONTS.mono}" font-size="10.5" font-weight="500" fill="${COLORS.muted}">LESS</text>
    ${palette
      .map(
        (c, i) =>
          `<rect x="${66 + i * 16}" y="232" width="11" height="11" rx="3" fill="${c}" />`,
      )
      .join("")}
    <text x="152" y="242" class="mono" font-family="${FONTS.mono}" font-size="10.5" font-weight="500" fill="${COLORS.muted}">MORE</text>
  `;

  return svgShell({
    width: 888,
    height: 260,
    title: "Contribution city",
    desc: `${totalContributions} public contributions over the last 52 weeks rendered in five flame-orange tones.`,
    styles,
    body,
  });
}

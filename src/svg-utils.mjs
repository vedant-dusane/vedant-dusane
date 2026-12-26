export function escapeXml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/**
 * Wraps text into at most `maxLines` lines, breaking on word boundaries and
 * appending an ellipsis on the last line only if truncated.
 */
export function wrapText(text, maxCharsPerLine, maxLines = 2) {
  const cleaned = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];
  const words = cleaned.split(" ");
  const lines = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length === maxLines - 1) {
        const rest = [word, ...words.slice(words.indexOf(word) + 1)].join(" ");
        lines.push(
          rest.length > maxCharsPerLine
            ? `${rest.slice(0, Math.max(1, maxCharsPerLine - 1)).trimEnd()}…`
            : rest,
        );
        return lines;
      }
      current =
        word.length > maxCharsPerLine
          ? `${word.slice(0, maxCharsPerLine - 1)}…`
          : word;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

/**
 * Builds an eased multi-stop SVG radialGradient stop list (8 stops, smoothstep).
 */
export function easedRadialStops(colorHex, maxOpacity = 0.9) {
  const stops = [
    [0, 1.0],
    [14, 0.92],
    [28, 0.74],
    [42, 0.52],
    [56, 0.32],
    [70, 0.16],
    [84, 0.05],
    [100, 0.0],
  ];
  return stops
    .map(
      ([offset, frac]) =>
        `<stop offset="${offset}%" stop-color="${colorHex}" stop-opacity="${(maxOpacity * frac).toFixed(3)}" />`,
    )
    .join("");
}

/**
 * Builds an eased multi-stop SVG linearGradient stop list (6 stops).
 */
export function easedLinearStops(
  fromHex,
  toHex,
  fromOpacity = 1,
  toOpacity = 1,
) {
  const stops = [
    [0, fromHex, fromOpacity],
    [20, fromHex, fromOpacity * 0.92 + toOpacity * 0.08],
    [45, fromHex, fromOpacity * 0.65 + toOpacity * 0.35],
    [68, toHex, fromOpacity * 0.35 + toOpacity * 0.65],
    [86, toHex, fromOpacity * 0.12 + toOpacity * 0.88],
    [100, toHex, toOpacity],
  ];
  return stops
    .map(
      ([offset, color, op]) =>
        `<stop offset="${offset}%" stop-color="${color}" stop-opacity="${op.toFixed(3)}" />`,
    )
    .join("");
}

export function svgShell({
  width,
  height,
  title,
  desc,
  defs = "",
  styles = "",
  body,
}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
  <title id="title">${escapeXml(title)}</title>
  <desc id="desc">${escapeXml(desc)}</desc>
  <defs>${defs}</defs>
  <style>
    text { text-rendering: geometricPrecision; }
    .mono { font-feature-settings: "zero" 1; font-variant-numeric: slashed-zero tabular-nums; }
    ${styles}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
  ${body}
</svg>
`;
}

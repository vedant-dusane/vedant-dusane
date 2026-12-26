import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function tryReadFontBase64(relPath) {
  const full = path.join(ROOT, "node_modules", relPath);
  if (!fs.existsSync(full)) return null;
  return fs.readFileSync(full).toString("base64");
}

export function buildFontFaceCss(which) {
  const rules = [];
  if (which.includes("display")) {
    const b64 = tryReadFontBase64(
      "@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2",
    );
    if (b64) {
      rules.push(
        `@font-face { font-family: 'Bricolage Grotesque'; font-weight: 800; font-style: normal; src: url('data:font/woff2;base64,${b64}') format('woff2'); }`,
      );
    }
  }
  if (which.includes("sans")) {
    const b64 = tryReadFontBase64(
      "@fontsource/instrument-sans/files/instrument-sans-latin-500-normal.woff2",
    );
    if (b64) {
      rules.push(
        `@font-face { font-family: 'Instrument Sans'; font-weight: 500; font-style: normal; src: url('data:font/woff2;base64,${b64}') format('woff2'); }`,
      );
    }
  }
  if (which.includes("mono")) {
    const b64 = tryReadFontBase64(
      "@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2",
    );
    if (b64) {
      rules.push(
        `@font-face { font-family: 'JetBrains Mono'; font-weight: 500; font-style: normal; src: url('data:font/woff2;base64,${b64}') format('woff2'); }`,
      );
    }
  }
  return rules.join("\n    ");
}

export async function fetchAvatarDataUri(handle, fetchImpl = fetch) {
  const url = `https://github.com/${encodeURIComponent(handle)}.png?size=256`;
  const res = await fetchImpl(url, {
    headers: { "User-Agent": "vedant-dusane-profile-readme" },
  });
  if (!res.ok) throw new Error(`Avatar fetch HTTP ${res.status}`);
  const ct = res.headers.get("content-type") || "image/png";
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 500) throw new Error("Avatar response too small");
  return `data:${ct.split(";")[0]};base64,${buf.toString("base64")}`;
}

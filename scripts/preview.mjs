import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");

// Convert minimal markdown headings/hr while keeping GitHub HTML intact for preview
const rendered = readme
  .replace(/^## (.+)$/gm, "<h2>$1</h2>")
  .replace(/^---$/gm, "<hr />");

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>GitHub README Preview — Vedant Dusane</title>
  <style>
    body { margin: 0; padding: 32px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    .mode-dark { background: #0d1117; color: #e6edf3; }
    .mode-light { background: #ffffff; color: #1f2328; }
    .sheet { max-width: 888px; margin: 0 auto; padding: 24px 32px; border-radius: 12px; border: 1px solid rgba(128,128,128,0.25); }
    h2 { margin-top: 28px; margin-bottom: 12px; padding-bottom: 6px; border-bottom: 1px solid rgba(128,128,128,0.25); }
    table { width: 100%; border-collapse: separate; border-spacing: 12px 0; }
    td { vertical-align: top; }
    img { max-width: 100%; height: auto; }
    a { color: #ff8a52; text-decoration: none; }
    hr { border: none; border-top: 1px solid rgba(128,128,128,0.25); margin: 28px 0; }
  </style>
</head>
<body class="mode-dark">
  <div class="sheet">${rendered}</div>
</body>
</html>
`;

fs.writeFileSync(path.join(ROOT, "preview.html"), html, "utf8");
console.log("Wrote preview.html (888px GitHub profile column).");

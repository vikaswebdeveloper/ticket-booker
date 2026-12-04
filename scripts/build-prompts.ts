/**
 * Rebuilds prompts/1-design-prompt.md and prompts/2-features-prompt.md from the project files:
 *   npm run prompts
 *
 * Each prompt = narrative text (scripts/prompt-parts/*.md) + every file of the project, complete and
 * verbatim (no summaries). DESIGN lists the design files (plus every loading.tsx and the PNG icons);
 * every other source file goes into the features prompt. package.json (exact versions), .env.example
 * and .gitignore are written into sections 2-3 of the features prompt. PNG files are embedded as base64.
 * Generated, private and temporary files (node_modules, builds, databases, .env, test output) are skipped.
 */
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const PARTS = path.join(__dirname, "prompt-parts");
const FENCE = "~~~~";

const SKIP_DIRS = new Set(["node_modules", ".next", ".next-e2e", ".git", "prompts", "uploads", ".emails", "certificates", "test-results", "playwright-report", "tests/e2e/.tmp", "scripts/prompt-parts"]);
const SKIP_FILE = (rel: string) =>
  /\.db(-journal)?$/.test(rel) || /\.tsbuildinfo$/.test(rel) || [".env", "next-env.d.ts", "package-lock.json", "AGENTS.md", "CLAUDE.md"].includes(rel);

const DESIGN_HEAD = [
  "postcss.config.mjs", "tsconfig.json", "next.config.ts", "app/globals.css", "app/layout.tsx", "app/icon.svg", "app/apple-icon.png",
  "app/not-found.tsx", "app/error.tsx", "lib/site.ts",
  "components/theme-toggle.tsx", "components/skeleton.tsx", "components/smart-image.tsx", "components/copy-text.tsx", "components/ui/select.tsx",
  "components/motion/spotlight.tsx", "components/motion/reveal.tsx", "components/motion/count-up.tsx",
  "components/site/logo.tsx", "components/site/navbar.tsx", "components/site/footer.tsx", "components/site/page-hero.tsx", "components/site/cta.tsx",
  "components/site/event-card.tsx", "components/site/featured-carousel.tsx", "components/site/city-picker.tsx", "components/site/locate-button.tsx",
  "components/site/city-bar.tsx", "components/site/event-filters.tsx", "components/site/business-menu.ts", "components/site/nav-dropdown.tsx", "components/site/fee-calculator.tsx",
  "components/site/amenity-icon.tsx", "components/site/legal-page.tsx",
  "components/event/countdown.tsx", "components/event/share-bar.tsx", "components/event/gallery.tsx", "components/event/mobile-book-bar.tsx", "components/event/section-nav.tsx",
  "components/admin/ui.tsx", "components/admin/charts.tsx", "components/admin/sidebar.tsx", "components/admin/profile-menu.tsx", "components/admin/back-button.tsx",
  "components/admin/event-picker.tsx", "components/admin/confirm-button.tsx", "components/admin/copy-link.tsx",
  "app/(site)/layout.tsx", "app/(site)/template.tsx", "app/(site)/page.tsx", "app/(site)/events/page.tsx",
  "app/(site)/terms/page.tsx", "app/(site)/privacy/page.tsx", "app/(site)/refund-policy/page.tsx", "app/(site)/delivery-policy/page.tsx",
  "app/business/(marketing)/layout.tsx", "app/business/(marketing)/template.tsx", "app/business/(marketing)/page.tsx",
  "app/business/(marketing)/features/page.tsx", "app/business/(marketing)/solutions/page.tsx", "app/business/(marketing)/pricing/page.tsx", "app/business/(marketing)/about/page.tsx",
  "app/business/(marketing)/contact/page.tsx", "app/business/(marketing)/contact/contact-form.tsx", "app/business/(marketing)/contact/actions.ts",
  "app/business/(marketing)/login/page.tsx", "app/business/admin/template.tsx",
];
const EMBEDDED_IN_INTRO = new Set(["package.json", ".env.example", ".gitignore"]);
const LANG: Record<string, string> = { ".ts": "ts", ".tsx": "tsx", ".js": "js", ".mjs": "js", ".json": "json", ".css": "css", ".svg": "svg", ".prisma": "prisma", ".md": "markdown" };
const BINARY = new Set([".png"]);

/** All project files as forward-slash paths, sorted. Folders are skipped by their path from the project root (app/uploads is code, /uploads is data). */
function listFiles(dir = ROOT, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    const rel = path.relative(ROOT, full).split(path.sep).join("/");
    if (statSync(full).isDirectory()) { if (!SKIP_DIRS.has(rel)) listFiles(full, out); }
    else if (!SKIP_FILE(rel)) out.push(rel);
  }
  return out.sort();
}

const readText = (rel: string) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n"); // same output on Windows

function embed(rel: string): string {
  const ext = path.extname(rel);
  if (BINARY.has(ext)) {
    const b64 = readFileSync(path.join(ROOT, rel)).toString("base64");
    const lines = b64.match(/.{1,100}/g)!.join("\n");
    return `#### File: \`${rel}\` (binary - decode the base64 below into this file, see section 12 note)\n\n${FENCE}base64\n${lines}\n${FENCE}\n\n`;
  }
  let text = readText(rel);
  if (text.startsWith(FENCE) || text.includes(`\n${FENCE}`)) throw new Error(`fence clash in ${rel}`);
  if (!text.endsWith("\n")) text += "\n";
  return `#### File: \`${rel}\`\n\n${FENCE}${LANG[ext] ?? "text"}\n${text}${FENCE}\n\n`;
}

/** package.json with exact versions (no ^ or ~) for dependencies and devDependencies. */
function pinnedPackageJson() {
  const pkg = JSON.parse(readText("package.json"));
  for (const key of ["dependencies", "devDependencies"]) for (const k of Object.keys(pkg[key] ?? {})) pkg[key][k] = String(pkg[key][k]).replace(/^[\^~]/, "");
  return JSON.stringify(pkg, null, 2) + "\n";
}

/** Fills sections 2 (package.json) and 3 (.env.example, .gitignore) of the features intro. */
function fillIntro(intro: string) {
  intro = intro.replace(/(## 2\. `package\.json` \(exact versions\)[\s\S]*?~~~~json\n)[\s\S]*?(~~~~\n)/, (_, a, b) => a + pinnedPackageJson() + b);
  const start = intro.indexOf("## 3. Environment files");
  if (start < 0) throw new Error("section 3 missing in features intro");
  let sec = intro.slice(start);
  const blocks = [readText(".env.example"), readText(".gitignore")];
  let i = 0;
  sec = sec.replace(/~~~~text\n[\s\S]*?~~~~\n/g, (m) => (i < 2 ? `~~~~text\n${blocks[i++].replace(/\n+$/, "")}\n~~~~\n` : m));
  if (i < 2) throw new Error("section 3 needs two text blocks");
  return intro.slice(0, start) + sec;
}

const part = (name: string) => readFileSync(path.join(PARTS, name), "utf8").replace(/\r\n/g, "\n");

function main() {
  const all = listFiles();
  const design = [...DESIGN_HEAD, ...all.filter((f) => f.endsWith("/loading.tsx")), ...all.filter((f) => f.startsWith("public/icons/"))];
  const missing = design.filter((f) => !all.includes(f));
  if (missing.length) throw new Error(`design files missing from the project: ${missing.join(", ")}`);
  const features = all.filter((f) => !design.includes(f) && !EMBEDDED_IN_INTRO.has(f) && f !== "README.md").concat(all.includes("README.md") ? ["README.md"] : []);

  const designPrompt = part("design_intro.md") + design.map(embed).join("") + part("design_outro.md").replace(/^\n+/, "");
  const featuresPrompt = fillIntro(part("features_intro.md")) + features.map(embed).join("") + part("features_outro.md").replace(/^\n+/, "");

  for (const [name, text] of [["design", designPrompt], ["features", featuresPrompt]] as const) {
    const bad = text.search(/[\u2013\u2014]/);
    if (bad >= 0) throw new Error(`${name} prompt contains an em/en dash near: ${text.slice(Math.max(0, bad - 40), bad + 40)}`);
  }
  mkdirSync(path.join(ROOT, "prompts"), { recursive: true });
  writeFileSync(path.join(ROOT, "prompts/1-design-prompt.md"), designPrompt);
  writeFileSync(path.join(ROOT, "prompts/2-features-prompt.md"), featuresPrompt);
  console.log(`design: ${design.length} files, ${designPrompt.length.toLocaleString()} chars | features: ${features.length} files, ${featuresPrompt.length.toLocaleString()} chars`);
}

main();

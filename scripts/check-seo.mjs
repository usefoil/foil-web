import { description as heroDescription, headline } from "./check-product-sections.mjs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const pages = [
  "index.html",
  "docs/iphone/index.html",
  "privacy/index.html",
  "blog/index.html",
  "blog/superwhisper-alternative-for-mac/index.html",
  "blog/wispr-flow-vs-superwhisper-vs-foil/index.html",
  "blog/wispr-flow-alternative-for-mac/index.html",
  "blog/does-wispr-flow-work-offline/index.html",
  "blog/wispr-flow-not-pasting-text/index.html",
];
const failures = [];
const titles = new Set();
const descriptions = new Set();

const vercelConfig = JSON.parse(await readFile(join(root, "vercel.json"), "utf8"));
for (const legacyHost of ["sayfoil.com", "www.sayfoil.com"]) {
  const redirect = vercelConfig.redirects?.find(
    (entry) => entry.has?.some((condition) => condition.type === "host" && condition.value === legacyHost)
  );

  assert(Boolean(redirect), `vercel.json must redirect legacy host ${legacyHost}`);
  assert(redirect?.destination === "https://foil.neonwatty.com/:path", `${legacyHost} must preserve paths on the canonical host`);
  assert(redirect?.permanent === true, `${legacyHost} redirect must be permanent`);
}

for (const page of pages) {
  const html = await readFile(join(root, page), "utf8");
  const title = one(html, /<title>([^<]+)<\/title>/g, page, "title");
  const description = one(
    html,
    /<meta\s+name="description"\s+content="([^"]+)"\s*>/g,
    page,
    "description",
  );
  const canonical = one(
    html,
    /<link rel="canonical" href="([^"]+)">/g,
    page,
    "canonical",
  );

  assert(Boolean(title?.trim()), `${page} title must not be empty`);
  assert(
    Boolean(description?.trim()),
    `${page} description must not be empty`,
  );
  assert(
    canonical?.startsWith("https://foil.neonwatty.com/"),
    `${page} canonical must use foil.neonwatty.com`,
  );
  assert(count(html, /<h1\b/g) === 1, `${page} must contain exactly one h1`);

  for (const property of [
    "og:title",
    "og:description",
    "og:type",
    "og:url",
    "og:image",
  ]) {
    assert(
      count(html, new RegExp(`<meta property="${property}"`, "g")) === 1,
      `${page} must contain one ${property}`,
    );
  }

  assert(
    count(html, /<meta name="twitter:card" content="summary_large_image">/g) ===
      1,
    `${page} must contain one large Twitter card`,
  );
  assert(
    !/<img\b(?![^>]*\b(?:alt|role)=)[^>]*>/i.test(html),
    `${page} contains an image without alt text`,
  );

  if (title) assert(!titles.has(title), `${page} title must be unique`);
  if (description) {
    assert(!descriptions.has(description), `${page} description must be unique`);
  }
  titles.add(title);
  descriptions.add(description);
}

const homepage = await readFile(join(root, "index.html"), "utf8");
const shareTitle = "Foil - Talk to your agents at the speed of thought";
assert(
  homepage.includes(`<meta property="og:description" content="${heroDescription}">`) &&
    homepage.includes(`<meta name="twitter:description" content="${heroDescription}">`) &&
    homepage.match(/<meta\s+name="description"\s+content="([^"]+)"/)?.[1] === heroDescription,
  "homepage and share descriptions must match the production introduction",
);
assert(
  homepage.includes('<meta name="robots" content="max-image-preview:large">'),
  "homepage must allow large image previews",
);
assert(
  homepage.includes('<meta property="og:image" content="https://foil.neonwatty.com/assets/foil-social-card.png?') &&
    homepage.includes('<meta name="twitter:image" content="https://foil.neonwatty.com/assets/foil-social-card.png?'),
  "share previews must use the versioned social card",
);
for (const name of [
  "twitter:title",
  "twitter:description",
  "twitter:image",
  "twitter:image:alt",
]) {
  assert(
    count(homepage, new RegExp(`<meta name="${name}"`, "g")) === 1,
    `homepage must contain one ${name}`,
  );
}

const receipt = JSON.parse(
  await readFile(join(root, "assets/foil-social-card-receipt.json"), "utf8"),
);
assert(
  receipt.text.includes(headline) && receipt.text.includes(heroDescription) &&
    homepage.includes(`<meta property="og:title" content="${shareTitle}">`) &&
    homepage.includes(`<meta name="twitter:title" content="${shareTitle}">`),
  "social card and share titles must preserve the approved headline",
);
assert(
  homepage.includes(
    `<meta property="og:image:width" content="${receipt.pixelWidth}">`,
  ) &&
    homepage.includes(
      `<meta property="og:image:height" content="${receipt.pixelHeight}">`,
    ),
  "homepage social dimensions must match the asset receipt",
);

const { artifacts } = JSON.parse(await readFile(join(root, "assets/appearance/receipt.json"), "utf8"));
// Keep checking the archived finishes alongside the captures on the homepage.
const appearanceAssets = ["ink", "menu", "brushed", "folded", "chrome"].flatMap((name) =>
  ["light", "dark"].map((mode) => `assets/appearance/${name}-${mode}.png`)
);
appearanceAssets.push("assets/appearance/ink-dark-recording-panel.png");
for (const file of appearanceAssets) {
  const entry = artifacts.find((item) => item.file === file);
  assert(entry, `no capture receipt for ${file}`);
  if (entry) await checkPng(file, entry.sha256, entry.width, entry.height);
}
// Every published setup and settings capture should agree with its approved source.
const guide = await readFile(join(root, "docs/iphone/index.html"), "utf8");
const imageRefs = new Set(
  [...(guide + homepage).matchAll(/(?:src|srcset)="\/?(assets\/(?:iphone|screenshots)\/[^"?]+\.png)/g)].map((m) => m[1]),
);
for (const directory of ["screenshots", "iphone"]) {
  const shots = JSON.parse(await readFile(join(root, "assets", directory, "receipt.json"), "utf8"));
  for (const shot of shots.artifacts) {
    await checkPng(shot.file, shot.sha256, shot.width, shot.height);
    imageRefs.delete(shot.file);
  }
}
assert(!imageRefs.size, `missing native image receipts for ${[...imageRefs].join(", ")}`);

for (const [name, seconds] of [["foil-dictation-brain", 12], ["foil-mac-walkthrough", 27]]) {
  const film = JSON.parse(await readFile(join(root, `assets/videos/${name}-receipt.json`), "utf8"));
  for (const { file, sha256 } of [...film.sourceAssets, ...film.artifacts]) {
    const content = await readFile(join(root, file));
    assert(createHash("sha256").update(content).digest("hex") === sha256, `walkthrough mismatch for ${file}`);
  }
  for (const { file, durationSeconds } of film.artifacts) {
    if (/\.(mp4|webm)$/.test(file)) {
      assert(durationSeconds === seconds, `expected ${seconds}-second demo: ${file}`);
    }
    // The iPhone film stays in the source archive. Only the Mac walkthrough ships.
    assert(homepage.includes(file) === (name === "foil-mac-walkthrough"), `unexpected homepage video reference state for ${file}`);
  }
}
assert(receipt.asset === "assets/foil-social-card.png", "receipt must describe the shared social image");
await checkPng(receipt.asset, receipt.sha256, receipt.pixelWidth, receipt.pixelHeight);

async function checkPng(file, sha256, width, height) {
  const bytes = await readFile(join(root, file));
  assert(createHash("sha256").update(bytes).digest("hex") === sha256, `unexpected image contents for ${file}`);
  assert(bytes.readUInt32BE(16) === width && bytes.readUInt32BE(20) === height, `unexpected dimensions for ${file}`);
}

if (failures.length) {
  console.error(failures.map((failure) => `- ${failure}`).join("\n"));
  process.exit(1);
}

console.log(`SEO check passed for ${pages.length} indexable pages.`);

function one(text, pattern, page, label) {
  const matches = [...text.matchAll(pattern)].map((match) => match[1]);
  assert(matches.length === 1, `${page} must contain exactly one ${label}`);
  return matches[0];
}

function count(text, pattern) {
  return [...text.matchAll(pattern)].length;
}

function assert(condition, message) {
  if (!condition) failures.push(message);
}

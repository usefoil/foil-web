import { checkThemeGallery } from "./check-theme-gallery.mjs";

const smokeUrl = normalizeBaseUrl(process.env.SMOKE_URL || process.env.VERCEL_URL || "");
const expectedCanonical = normalizeBaseUrl(process.env.SITE_URL || "https://foil.neonwatty.com");
const expectPostHog = process.env.EXPECT_POSTHOG === "1";
const expectSentry = process.env.EXPECT_SENTRY === "1";
const expectedPostHogHost = normalizeBaseUrl(process.env.POSTHOG_HOST || "https://us.i.posthog.com");
const expectedAnalyticsEnv = process.env.EXPECTED_ANALYTICS_ENV || "";
const failures = [];
const fetchedAssets = new Set();
const seenEvents = new Set();
const canonicals = new Set();
const requiredEvents = [
  "install_click",
  "dmg_click",
  "local_provider_guide_click",
  "bridge_interest_click",
  "blog_cta_click"
];
const macDownload = "https://github.com/usefoil/foil/releases/download/v1.19.0/Foil-1.19.0-macos.dmg";
const requiredPages = [
  { path: "/", content: "Upgrade your iPhone’s speech-to-text using the power of your Mac." },
  { path: "/docs/iphone/", content: "Connect your iPhone" },
  { path: "/privacy/", content: "Foil privacy notes" },
  { path: "/blog/", content: "Mac dictation notes" },
  { path: "/blog/superwhisper-alternative-for-mac/", content: "Superwhisper alternative" },
  { path: "/blog/wispr-flow-vs-superwhisper-vs-foil/", content: "Wispr Flow vs Superwhisper vs Foil" },
  { path: "/blog/wispr-flow-alternative-for-mac/", content: "Wispr Flow alternative" },
  { path: "/blog/does-wispr-flow-work-offline/", content: "Does Wispr Flow work offline" },
  { path: "/blog/wispr-flow-not-pasting-text/", content: "Wispr Flow Not Pasting Text" }
];

if (!smokeUrl) {
  console.log("Deployed smoke check skipped: set SMOKE_URL or VERCEL_URL to verify a preview/production deployment.");
  process.exit(0);
}

const pageBodies = [];
for (const page of requiredPages) {
  const { url, body } = await fetchText(page.path);
  assert(body.includes(page.content), `${url.href} missing expected launch content`);
  if (page.path === "/") {
    checkThemeGallery(body, assert);
    assert(body.includes('class="button phone-guide" href="/docs/iphone/"'), "missing iPhone setup guide link");
    const iphone = body.match(/<section id="iphone"[^>]*>([\s\S]*?)<\/section>/)?.[1] || "";
    assert(iphone.includes('src="/assets/iphone/foil-signals.svg"'), "missing iPhone dictation diagram");
    assert(iphone.includes('srcset="/assets/iphone/foil-signals-still.svg"'), "missing reduced-motion diagram");
    const hero = body.match(/<section class="hero [^>]+>([\s\S]*?)<\/section>/)?.[1] || "";
    assert(hero.includes(`href="${macDownload}"`) && hero.includes("Download for Mac"), "missing hero Mac download");
    assert(hero.includes('href="https://testflight.apple.com/join/uraQHmqj"') && hero.includes("Join the iPhone beta"), "missing hero TestFlight link");
    assert(body.includes('class="button phone-join" href="https://testflight.apple.com/join/uraQHmqj"') && /Join the iPhone beta\s*<\/a>/.test(body), "missing public TestFlight button");
    assert(body.includes(`href="${macDownload}.sha256"`), "missing current Mac checksum");
  } else if (page.path === "/docs/iphone/") {
    assert(body.includes(`href="${macDownload}"`), "iPhone setup guide must link to the current Mac download");
  }
  const image = checkPageMetadata(page.path, body, url.href);
  collectAnalyticsEvents(body);
  await checkLocalReferences(page.path, body, image);
  pageBodies.push(body);
}

await checkRobots();
await checkSitemap();
await checkRequiredAssets([
  "/assets/videos/foil-dictation-brain-receipt.json",
  "/assets/screenshots/receipt.json",
  "/assets/iphone/receipt.json",
  "/assets/appearance/receipt.json"
]);
checkLaunchSurface(pageBodies.join("\n"));

for (const eventName of requiredEvents) {
  assert(seenEvents.has(eventName), `deployed HTML missing analytics event hook: ${eventName}`);
}

if (expectPostHog || expectSentry) {
  const config = await readAnalyticsConfig();

  if (expectPostHog) {
    checkPostHogConfig(config);
  }

  if (expectSentry) {
    checkSentryConfig(config);
  }
}

if (failures.length) {
  console.error(failures.map((failure) => `- ${failure}`).join("\n"));
  process.exit(1);
}

console.log(
  `Deployed smoke check passed for ${smokeUrl}: ${requiredPages.length} pages, ${fetchedAssets.size} local references, ${requiredEvents.length} conversion events${expectPostHog ? ", PostHog config" : ""}${expectSentry ? ", Sentry config" : ""}`
);

async function checkRobots() {
  const { url, body } = await fetchText("/robots.txt");
  assert(body.includes(`Sitemap: ${expectedCanonical}/sitemap.xml`), `${url.href} sitemap must use ${expectedCanonical}`);
}

async function checkSitemap() {
  const { url, body } = await fetchText("/sitemap.xml");
  assert(body.includes(`<loc>${expectedCanonical}/</loc>`), `${url.href} missing home loc`);

  for (const [, loc] of body.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    assert(canonicals.has(loc), `${url.href} loc has no matching fetched page canonical: ${loc}`);
  }

  for (const canonical of canonicals) {
    assert(body.includes(`<loc>${canonical}</loc>`), `deployed sitemap missing canonical: ${canonical}`);
  }
}

async function checkRequiredAssets(paths) {
  for (const path of paths) {
    const target = new URL(path, `${smokeUrl}/`);
    const response = await fetch(target, { redirect: "follow" });
    await response.body?.cancel();
    assert(response.ok, `${target.href} returned HTTP ${response.status}`);
  }
}

function checkPageMetadata(path, body, href) {
  const canonical = singleMatch(body, /<link rel="canonical" href="([^"]+)">/g, `${href} canonical`);
  const ogUrl = singleMatch(body, /<meta property="og:url" content="([^"]+)">/g, `${href} og:url`);
  const ogImage = singleMatch(body, /<meta property="og:image" content="([^"]+)">/g, `${href} og:image`);
  const expectedPageCanonical = `${expectedCanonical}${path}`;

  if (canonical) {
    canonicals.add(canonical);
    assert(canonical === expectedPageCanonical, `${href} canonical must be ${expectedPageCanonical}`);
  }

  if (canonical && ogUrl) {
    assert(ogUrl === canonical, `${href} og:url must match canonical`);
  }

  if (ogImage) {
    assert(ogImage.startsWith(`${expectedCanonical}/assets/`), `${href} og:image must use an absolute asset URL`);
  }
  return ogImage?.startsWith(`${expectedCanonical}/assets/`) ? ogImage.slice(expectedCanonical.length) : null;
}

function collectAnalyticsEvents(body) {
  for (const [, eventName] of body.matchAll(/data-analytics-event="([^"]+)"/g)) {
    seenEvents.add(eventName);
  }
}

async function checkLocalReferences(pagePath, body, image) {
  const pageUrl = new URL(pagePath, `${smokeUrl}/`);

  // Keep the cache key and verify the page's social image on this deployment too.
  const references = [...body.matchAll(/\b(?:href|src|srcset|poster)="([^"]+)"/g)].map((match) => match[1]);
  if (image) references.push(image);
  for (const rawValue of references) {
    const value = rawValue.split("#")[0];

    if (!value || value === "/" || /^(https?:|mailto:|tel:)/.test(value)) {
      continue;
    }

    const target = new URL(value, pageUrl);

    if (target.origin !== new URL(smokeUrl).origin) {
      continue;
    }

    const assetPath = target.pathname + target.search;
    if (fetchedAssets.has(assetPath)) {
      continue;
    }

    fetchedAssets.add(assetPath);
    const response = await fetch(target, { redirect: "follow" });
    await response.body?.cancel();
    assert(response.ok, `${pageUrl.href} references ${rawValue}, but ${target.href} returned HTTP ${response.status}`);
  }
}

function checkLaunchSurface(allHtml) {
  assert(!/mean-weasel\.github\.io\/foil|usefoil\.github\.io\/foil/i.test(allHtml), "deployed HTML contains a stale GitHub Pages canonical URL");
  assert(!/bridge[^.]{0,90}\b(shipped|released|available|download|install)\b/i.test(allHtml), "deployed HTML contains possible unsupported bridge availability claim");
  assert(allHtml.includes("Foil 1.19.0"), "deployed install trust copy must mention current release Foil 1.19.0");
  assert(allHtml.includes("assets/screenshots/foil-app-transcription-provider.png"), "deployed home page must include current Transcription provider app shell screenshot");
  assert(allHtml.includes("assets/videos/foil-dictation-brain.mp4"), "deployed home page must include the Foil hero walkthrough MP4");
  assert(allHtml.includes("assets/videos/foil-dictation-brain.webm"), "deployed home page must include the Foil hero walkthrough WebM");
  assert(allHtml.includes("assets/videos/foil-dictation-brain-poster.png"), "deployed home page must include the Foil hero walkthrough poster");
  assert(allHtml.includes("Foil downloads are hosted on GitHub Releases"), "deployed privacy page must disclose GitHub Releases downloads");
  assert(allHtml.includes("PostHog analytics are intentionally narrow"), "deployed privacy page must disclose narrow PostHog analytics");
  assert(allHtml.includes("Supabase capture is not used by this static site"), "deployed privacy page must disclose current Supabase capture status");
  assert(allHtml.includes("session recording") && allHtml.includes("disabled"), "deployed privacy surface must disclose disabled session recording");

  if (expectSentry) {
    assert(allHtml.includes("Sentry browser error monitoring"), "deployed privacy page must disclose Sentry status when EXPECT_SENTRY=1");
    assert(allHtml.includes("browser errors, not session replay"), "deployed privacy page must disclose Sentry browser-error scope when EXPECT_SENTRY=1");
  }
}

async function readAnalyticsConfig() {
  const { url, body } = await fetchText("/analytics-config.js");
  const match = body.match(/window\.FOIL_ANALYTICS_CONFIG = Object\.freeze\(([\s\S]*?)\);\s*$/);
  assert(match, `${url.href} does not expose FOIL_ANALYTICS_CONFIG`);

  if (!match) {
    return {};
  }

  try {
    return JSON.parse(match[1]);
  } catch (error) {
    assert(false, `${url.href} has unparsable analytics config JSON: ${error.message}`);
    return {};
  }
}

function checkPostHogConfig(config) {
  assert(typeof config.posthogKey === "string" && config.posthogKey.startsWith("phc_"), "PostHog key is missing from deployed analytics config");
  assert(normalizeBaseUrl(config.posthogHost) === expectedPostHogHost, `PostHog host must be ${expectedPostHogHost}`);
  assert(normalizeBaseUrl(config.siteUrl) === expectedCanonical, `analytics siteUrl must be ${expectedCanonical}`);

  if (expectedAnalyticsEnv) {
    assert(config.environment === expectedAnalyticsEnv, `analytics environment must be ${expectedAnalyticsEnv}`);
  }
}

function checkSentryConfig(config) {
  assert(typeof config.sentryDsn === "string" && /^https:\/\/[^@]+@[^/]+\/\d+/.test(config.sentryDsn), "Sentry DSN is missing from deployed analytics config");
  assert(typeof config.sentryEnvironment === "string" && config.sentryEnvironment.length > 0, "Sentry environment is missing from deployed analytics config");
  assert(typeof config.sentryRelease === "string" && config.sentryRelease.length > 0, "Sentry release is missing from deployed analytics config");
}

async function fetchText(path) {
  const url = new URL(path, `${smokeUrl}/`);
  const response = await fetch(url, { redirect: "follow" });
  const body = await response.text();

  assert(response.ok, `${url.href} returned HTTP ${response.status}`);
  return { url, body };
}

function singleMatch(text, pattern, label) {
  const matches = [...text.matchAll(pattern)].map((match) => match[1]);
  assert(matches.length === 1, `${label} must appear exactly once`);
  return matches[0];
}

function normalizeBaseUrl(value) {
  const trimmed = String(value || "").trim();

  if (!trimmed) {
    return "";
  }

  const withProtocol = /^https?:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`;
  return withProtocol.replace(/\/$/, "");
}

function assert(condition, message) {
  if (!condition) {
    failures.push(message);
  }
}

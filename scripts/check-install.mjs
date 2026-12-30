import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const failures = [];
const release = {
  version: "1.17.1",
  tag: "v1.17.1",
  published: "December 25, 2026",
  dmgName: "Foil-1.17.1-macos.dmg",
  dmgSize: "26351456",
  sha256: "8961e1c66f208a279acf473a1dd49b773fb34ad325cd64dfd763e710ba596d92",
  tapRepo: "https://github.com/mean-weasel/homebrew-foil",
  tapCommand: "brew tap mean-weasel/foil https://github.com/mean-weasel/homebrew-foil",
  caskCommand: "brew install --cask foil",
  releaseRepo: "https://github.com/usefoil/foil"
};
const homepage = await readText("index.html");
const guide = await readText("docs/iphone/index.html");
const privacy = await readText("privacy/index.html");
const installDoc = await readText("docs/install-download.md");
const launchCheck = await readText("scripts/check-launch.mjs");
const allText = `${homepage}\n${privacy}\n${installDoc}\n${launchCheck}`;
const checksumUrl = `${release.releaseRepo}/releases/download/${release.tag}/${release.dmgName}.sha256`;
const dmgUrl = `${release.releaseRepo}/releases/download/${release.tag}/${release.dmgName}`;
const shortenedSha = `${release.sha256.slice(0, 8)}...${release.sha256.slice(-7)}`;

for (const requiredText of [
  release.tapCommand,
  release.caskCommand,
  `Foil ${release.version}`,
  release.tag,
  release.published,
  release.dmgName,
  release.dmgSize,
  release.sha256,
  shortenedSha,
  checksumUrl,
  release.tapRepo,
  "GitHub Releases",
  "Homebrew",
  "Signed and notarized",
  "mean-weasel/foil",
  "usefoil/foil",
  "HTTP 200",
  "content-length: 26351456"
]) {
  assert(allText.includes(requiredText), `install trust surface missing ${requiredText}`);
}

assert(homepage.includes(`href="${release.releaseRepo}/releases/latest"`), "homepage must link manual DMG CTA to latest release");
assert(homepage.includes(`href="${release.releaseRepo}/releases"`), "homepage must link all releases");
assert(homepage.includes(`href="${checksumUrl}"`), "homepage must link checksum asset");
const hero = homepage.match(/<section class="hero [^>]+>([\s\S]*?)<\/section>/)?.[1] || "";
assert(hero.includes(`href="${dmgUrl}"`) && /Download for Mac\s*<\/a>/.test(hero), "hero must download the verified release DMG");
assert(hero.includes("Connect your iPhone or iPad to powerful Whisper models running locally on your Mac."), "hero must explain local transcription on Mac for iPhone and iPad");
assert(hero.includes("Private. Self-hosted. Free forever."), "hero must include the approved privacy and pricing message");
assert(homepage.includes('data-analytics-event="install_click"'), "homepage must track Homebrew install intent");
assert(homepage.includes('data-analytics-event="dmg_click"'), "homepage must track DMG intent");
assert(privacy.includes("Foil downloads are hosted on GitHub Releases"), "privacy page must disclose GitHub Releases downloads");
assert(privacy.includes("Homebrew cask points to the same release artifact"), "privacy page must disclose Homebrew cask");
assert(!/bridge[^.]{0,90}\b(shipped|released|available|download|install)\b/i.test(allText), "install trust surface must not imply bridge availability");

assert(homepage.includes('id="iphone"') && homepage.includes("Public beta · TestFlight"), "label iPhone beta access");
assert(homepage.includes("same Wi-Fi") && homepage.includes("Foil for Mac 1.17.0"), "explain iPhone requirements");
const betaURL = "https://testflight.apple.com/join/uraQHmqj";
assert(hero.includes(`href="${betaURL}"`) && /Join the iPhone beta\s*<\/a>/.test(hero), "hero must link to the public beta");
assert(homepage.includes('class="button phone-guide" href="/docs/iphone/"'), "link to the illustrated iPhone setup guide");
assert(guide.includes(`href="${dmgUrl}"`), "the iPhone guide must download the current Mac release");
assert(guide.includes(`href="${betaURL}"`), "the iPhone guide must use the public TestFlight invitation");
const inviteLinks = [...homepage.matchAll(/href="(https:\/\/testflight\.apple\.com\/join\/[^"]+)"/g)];
assert(inviteLinks.length > 0 && inviteLinks.every(([, url]) => url === betaURL), "use the approved TestFlight invitation");
assert(homepage.includes(`class="button phone-join" href="${betaURL}"`) && /Join the iPhone beta\s*<\/a>/.test(homepage), "show the iPhone join button");

if (failures.length) {
  console.error(failures.map((failure) => `- ${failure}`).join("\n"));
  process.exit(1);
}

console.log(`Install check passed for Foil ${release.version} and Homebrew cask trust copy.`);

async function readText(relativePath) {
  return readFile(join(root, relativePath), "utf8");
}

function assert(condition, message) {
  if (!condition) {
    failures.push(message);
  }
}

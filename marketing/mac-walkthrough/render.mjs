// Render the offline composition frame by frame, then verify the actual decodes.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright-core");
assert(process.argv[2], "Pass an empty scratch directory");
const scratch = resolve(process.argv[2]);
mkdirSync(join(scratch, "frames"));
process.chdir(fileURLToPath(new URL("../..", import.meta.url)));

const project = "marketing/mac-walkthrough";
const source = project + "/index.html";
const name = "foil-mac-walkthrough";
const destination = "assets/videos/";
const fps = 30;
const seconds = 27;
const posterSeconds = 3.4;
const viewport = { width: 1600, height: 900 };
const sha = file => createHash("sha256").update(readFileSync(file)).digest("hex");
const read = file => JSON.parse(readFileSync(file));
const receipts = ["assets/screenshots/receipt.json", "assets/appearance/receipt.json", "marketing/hero-animation/assets/receipt.json"];
const captures = new Map(receipts.flatMap(file => {
  const receipt = read(file);
  return receipt.artifacts ? receipt.artifacts.map(a => [a.file, a.sha256])
    : receipt.assets.map(a => ["marketing/hero-animation/assets/" + a.file, a.sha256]);
}));
const images = Array.from(readFileSync(source, "utf8").matchAll(/<img[^>]+src="([^"]+)"/g), m => join(project, m[1]));
for (const file of images) {
  if (file !== "assets/foil-ink.svg") assert.equal(sha(file), captures.get(file), file);
}
const sourceAssets = [source, project + "/render.mjs", ...receipts, ...images].map(file => ({ file, sha256: sha(file) }));

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-background-networking", "--mute-audio"] });
const pathFor = n => join(scratch, "frames", String(n).padStart(4, "0") + ".png");
try {
  const page = await browser.newPage({ viewport, offline: true });
  await page.goto(pathToFileURL(resolve(source)).href + "?render");
  await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
  const cdp = await page.context().newCDPSession(page);
  for (let n = 0; n < seconds * fps; n++) {
    const changed = await page.evaluate(t => {
      window.seek(t);
      const snapshot = document.body.innerHTML;
      if (window.last === snapshot) return false;
      window.last = snapshot;
      return true;
    }, n / fps);
    if (changed) {
      const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
      writeFileSync(pathFor(n), Buffer.from(data, "base64"));
    } else copyFileSync(pathFor(n - 1), pathFor(n));
  }
} finally {
  await browser.close();
}
const describe = file => ({
  file: destination + file, pixelWidth: viewport.width, pixelHeight: viewport.height,
  byteCount: statSync(join(scratch, file)).size, sha256: sha(join(scratch, file))
});
const poster = name + "-poster.png";
copyFileSync(pathFor(Math.round(posterSeconds * fps)), join(scratch, poster));
const artifacts = [describe(poster)];
for (const [ext, codec, settings] of [
  ["mp4", "h264", ["-c:v", "libx264", "-crf", "18", "-movflags", "+faststart"]],
  ["webm", "vp9", ["-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "24", "-row-mt", "1", "-cpu-used", "3"]]
]) {
  const file = name + "." + ext;
  const path = join(scratch, file);
  execFileSync("ffmpeg", ["-loglevel", "error", "-threads", "1", "-filter_threads", "1", "-framerate", String(fps),
    "-i", join(scratch, "frames", "%04d.png"), "-an", "-pix_fmt", "yuv420p", "-threads", "2",
    ...settings, path], { stdio: "inherit" });
  const { streams, format } = JSON.parse(execFileSync("ffprobe", [
    "-v", "error", "-count_frames", "-show_streams", "-show_format", "-of", "json", path
  ]));
  assert.equal(streams.length, 1);
  const s = streams[0];
  assert.deepEqual([s.codec_type, s.codec_name, s.pix_fmt, s.width, s.height, s.r_frame_rate, +s.nb_read_frames, +format.duration],
    ["video", codec, "yuv420p", viewport.width, viewport.height, fps + "/1", fps * seconds, seconds]);
  artifacts.push({ ...describe(file), durationSeconds: seconds, codec, frameRate: s.r_frame_rate });
  console.log("Verified", file, s.nb_read_frames, "silent frames.");
}

for (const input of sourceAssets) assert.equal(sha(input.file), input.sha256, input.file);
for (const output of artifacts) copyFileSync(join(scratch, output.file.slice(destination.length)), output.file);
writeFileSync(destination + name + "-receipt.json", JSON.stringify({
  schemaVersion: 1,
  captureType: "mac-walkthrough-rendered-from-verified-appshots",
  sourceReceipts: receipts,
  generator: { tools: ["Playwright Core 1.66.1", "Chrome " + browser.version(), "ffmpeg"],
    renderSettings: { fps, ...viewport, posterSeconds, mp4CRF: 18, webmCRF: 24 } },
  asset: name, sourceComposition: source, sourceAssets,
  concept: {
    title: "Foil for Mac",
    notes: "The five production chapters and text use current Ink captures of the Mac status panels, menu, Transcription and Home. The example outputs, action labels and waveform illustrate features and contain no real usage data."
  },
  artifacts
}, null, 2) + "\n");

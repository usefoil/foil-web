// Run after the PNG sequence render described in README.md.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

assert(process.argv[2], "Pass a fresh Hyperframes PNG sequence directory.");
const frames = resolve(process.argv[2]);
process.chdir(fileURLToPath(new URL("../..", import.meta.url)));
const project = "marketing/hero-animation";
const source = project + "/index.html";
const inputs = project + "/assets/receipt.json";
const destination = "assets/videos/";
const name = "foil-dictation-brain";
const poster = name + "-poster.png";
// The iPhone demo ends before the desktop transition starts in the full composition.
const compositionSeconds = 27;
const seconds = 12;
assert.match(readFileSync(source, "utf8"), new RegExp(`id="desktop" data-start="${seconds}"`),
  "Check the iPhone cut against the start of the desktop chapter.");
const fps = 30;
const count = seconds * fps;
const scratch = join(frames, "video");
const hash = file => createHash("sha256").update(readFileSync(file)).digest("hex");
const entries = JSON.parse(readFileSync(inputs)).assets;
const sources = [source, inputs, project + "/assets/brand/foil-ink.svg"];
for (const { file, sha256 } of entries) {
  const path = project + "/assets/" + file;
  assert.equal(hash(path), sha256, path);
  sources.push(path);
}
const sourceAssets = sources.map(file => ({ file, sha256: hash(file) }));

// Alpha in a light scene can leave black text on a black background in H.264.
const sequence = readdirSync(frames).filter(file => file.endsWith(".png")).sort();
assert.equal(sequence.length, compositionSeconds * fps);
for (const [index, frame] of sequence.entries()) {
  assert.equal(frame, "frame_" + String(index + 1).padStart(6, "0") + ".png");
  const bytes = readFileSync(join(frames, frame));
  assert.equal(bytes.readUInt32BE(16), 1600, frame);
  assert.equal(bytes.readUInt32BE(20), 900, frame);
  assert.equal(bytes[25], 2, "Expected opaque RGB in " + frame);
}

mkdirSync(scratch, { recursive: true });
const capture = file => ({
  file: destination + file,
  pixelWidth: 1600, pixelHeight: 900,
  byteCount: statSync(join(scratch, file)).size,
  sha256: hash(join(scratch, file))
});
const posterSeconds = 9.7;
copyFileSync(join(frames, sequence[Math.round(posterSeconds * fps)]), join(scratch, poster));
const artifacts = [capture(poster)];
const codecs = [
  ["mp4", "h264", ["-c:v", "libx264", "-crf", "18", "-preset", "medium", "-movflags", "+faststart"]],
  ["webm", "vp9", ["-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "24", "-row-mt", "1", "-cpu-used", "3"]]
];

for (const [ext, codec, settings] of codecs) {
  const file = name + "." + ext;
  const path = join(scratch, file);
  execFileSync("ffmpeg", [
    "-loglevel", "error", "-y", "-threads", "1", "-filter_threads", "1", "-framerate", String(fps), "-start_number", "1",
    "-i", join(frames, "frame_%06d.png"), "-frames:v", String(count), "-an", "-pix_fmt", "yuv420p", "-threads", "2",
    ...settings, path
  ], { stdio: "inherit" });
  const { streams, format } = JSON.parse(execFileSync("ffprobe", [
    "-v", "error", "-threads", "2", "-count_frames", "-show_streams", "-show_format", "-of", "json", path
  ]));
  assert.equal(streams.length, 1);
  const stream = streams[0];
  assert.deepEqual([stream.codec_type, stream.codec_name, stream.pix_fmt, stream.width, stream.height],
    ["video", codec, "yuv420p", 1600, 900]);
  assert.equal(Number(stream.nb_read_frames), count);
  assert.equal(Number(format.duration), seconds);
  assert.equal(stream.r_frame_rate, fps + "/1");
  artifacts.push({ ...capture(file), durationSeconds: seconds, codec, frameRate: stream.r_frame_rate });
  console.log("Verified", file, count, "silent frames.");
}

for (const { file, sha256 } of sourceAssets) assert.equal(hash(file), sha256, file);
for (const { file } of artifacts) copyFileSync(join(scratch, file.slice(destination.length)), file);
const receipt = {
  schemaVersion: 1,
  captureType: "hyperframes-generated-hero-animation-from-verified-appshots",
  sourceReceipts: [inputs],
  generator: {
    tools: ["Hyperframes 0.7.40", "GSAP 3.14.2", "ffmpeg"],
    renderSettings: { fps, width: 1600, height: 900, quality: "standard", workers: 1, mp4CRF: 18, webmCRF: 24, posterSeconds },
    webCut: { compositionSeconds, startSeconds: 0, durationSeconds: seconds, frames: count }
  },
  asset: name,
  sourceComposition: source,
  sourceAssets,
  concept: {
    title: "Foil on iPhone",
    notes: "Foil Keyboard sends speech to Whisper on a paired Mac. The transcript returns to the note on iPhone. The website uses the opening chapter of the full composition."
  },
  artifacts
};
writeFileSync(destination + name + "-receipt.json", JSON.stringify(receipt, null, 2) + "\n");

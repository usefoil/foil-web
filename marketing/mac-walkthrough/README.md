# Foil for Mac

The 27-second walkthrough retains the five chapter timings and text from the [production composition](https://github.com/usefoil/foil-web/blob/f072345/marketing/hero-animation/index.html). Open `index.html` directly to preview it. The screenshots come from Mac 1.19.0 in Ink. The two example messages, feature labels and animated waveform are illustrations.

## Rebuild

From the root of the website repository on macOS, use Node 22 or later, Chrome, Helvetica Neue, Menlo, ffmpeg with libx264 and libvpx-vp9, and ffprobe. The temporary install keeps the rendering dependency out of the website bundle.

```sh
scratch="$(mktemp -d)"
npm install --prefix "$scratch" --ignore-scripts --no-audit --no-fund playwright-core@1.66.1
NODE_PATH="$scratch/node_modules" node marketing/mac-walkthrough/render.mjs "$scratch"
```

The renderer checks each source capture against its receipt. It uses a single offline browser page and deterministic timestamps. It publishes both formats and a poster to `assets/videos` only after verifying that each format decodes to 810 silent frames at 1600 × 900 and 30 fps. Review both videos at 0, 1.5, 3.4, 7, 15, 20 and 25 seconds and compare the poster with frame 102 (zero-based).

The [receipt](../../assets/videos/foil-mac-walkthrough-receipt.json) records source and output checksums. The iPhone demo has a separate composition and encoder.

# Foil on iPhone

The website plays the first 12 seconds of the silent 27-second composition. The clip ends with the finished note on iPhone. The source retains the desktop and theme chapters for other uses. The [capture receipt](assets/receipt.json) lists the native views and synthetic data. The phone frame, sample note, waveform and transfer diagram are illustrations.

| Time in source | Content |
| --- | --- |
| 0–12 s | The iPhone keyboard switches from ready to listening to transcribing. Audio moves toward the paired Mac. Text returns to the sample note. |
| 12–18.2 s | The Mac shortcut and local Whisper panels precede the menu. The menu shows Right Command and the latest transcript. |
| 18.2–27 s | The General pane shows Theme. Four iPhone keyboard finishes appear with a line about System. |

## Regeneration

Run from the repository root on a Mac with Helvetica Neue, Node 22 or later, ffmpeg with libx264 and libvpx-vp9, and ffprobe. Hyperframes loads GSAP 3.14.2 while rendering. The deployed video requires neither GSAP nor Hyperframes.

1. Replace changed native captures and update their dimensions, source revisions, descriptions and SHA-256 values in `assets/receipt.json` in this directory. Confirm that the public builds still match the depicted controls.
2. Run the following commands. Use a fresh scratch directory for every run. The encoder verifies the native captures, frame sequence, video formats and duration before updating both videos, the poster and the [website receipt](../../assets/videos/foil-dictation-brain-receipt.json).

```sh
scratch="$(mktemp -d)"
npx --yes hyperframes@0.7.40 validate marketing/hero-animation
npx --yes hyperframes@0.7.40 render marketing/hero-animation \
  --format png-sequence --fps 30 --quality standard --workers 1 --strict \
  --output "$scratch/frames"
node marketing/hero-animation/encode.mjs "$scratch/frames"
```

3. The encoder validates all 810 opaque RGB frames and writes frames 1 through 360 to both silent videos. Check each format at 0, 2.8, 5.5 and 8.8 seconds. Compare the poster to frame 292 at 9.7 seconds. The last frame should still show the completed note before the desktop transition. Verify playback in the hosted preview and keep render intermediates outside the repository.

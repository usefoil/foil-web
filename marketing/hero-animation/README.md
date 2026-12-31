# Foil on iPhone and Mac

This silent, 27-second product walkthrough uses the native views listed in [the capture receipt](assets/receipt.json). The interface samples use synthetic content. The phone frame, sample note, waveform and transfer diagram are illustrations. The Mac recording panel shows a separate desktop session.

| Time | What to check |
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

3. Review both outputs at the chapter boundaries, check the poster against the result at 9.7 seconds, and verify the player in the hosted preview. Both encodings use the same 810 opaque RGB frames, with no audio. Keep the rendered intermediates outside the repository.

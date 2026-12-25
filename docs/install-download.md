# Foil Install And Download Trust

This document records the launch install surface that `foil.neonwatty.com`
points people toward. The legacy `sayfoil.com` domain redirects to the same
path on the canonical subdomain.

## Current Public Release

Verified on December 24, 2026.

- Release repo: `usefoil/foil`
- Latest release: `v1.17.1`
- Release name: `Foil 1.17.1`
- Published: December 25, 2026 UTC
- DMG asset: `Foil-1.17.1-macos.dmg`
- DMG size from GitHub API: `26351456` bytes
- DMG SHA-256: `8961e1c66f208a279acf473a1dd49b773fb34ad325cd64dfd763e710ba596d92`
- Checksum asset:
  `https://github.com/usefoil/foil/releases/download/v1.17.1/Foil-1.17.1-macos.dmg.sha256`

The hero downloads the verified DMG directly. The install FAQ links to GitHub
Releases and shows the shortened SHA-256 fingerprint `8961e1c6...a596d92`.

## Homebrew Cask

Verified on December 24, 2026.

- Tap repo: `mean-weasel/homebrew-foil`
- Cask path: `Casks/foil.rb`
- Install command:

```sh
brew tap mean-weasel/foil https://github.com/mean-weasel/homebrew-foil
brew install --cask foil
```

- Cask version: `1.17.1`
- Cask SHA-256:
  `8961e1c66f208a279acf473a1dd49b773fb34ad325cd64dfd763e710ba596d92`
- Cask URL:
  `https://github.com/usefoil/foil/releases/download/v1.17.1/Foil-1.17.1-macos.dmg`.

The download was verified with `curl -ILs` and the final response returned
HTTP 200 with `content-disposition: attachment; filename=Foil-1.17.1-macos.dmg`
and `content-length: 26351456`.

## Copy Guardrails

- Update the hero DMG link and its deployed check with each verified release.
- Keep the Homebrew commands and latest release link in the install FAQ.
- Keep bridge reliability work described only as future-facing.
- Update this document and `scripts/check-install.mjs` before changing release
  version, checksum, tap URL, or install command copy.

## Verification

Run `npm run check:install` for the install/download source scan. It is also
included in `npm run check:launch`.

Run `npm run check:release` when preparing or auditing a Foil app release. This
networked check compares the pinned website release metadata against GitHub's
latest `usefoil/foil` release, the published `.sha256` asset, and the Homebrew
cask version/SHA/URL. Keep it separate from normal launch CI so transient
GitHub or Homebrew network issues do not make offline launch checks flaky.

## iPhone beta rollout

The [public TestFlight invitation](https://testflight.apple.com/join/uraQHmqj)
opens Foil Dictation in the Foil iPhone Beta group. Build 47 was approved
for external testing. Keep a current approved build in that group.

1. Verify the published DMG, checksum, update feed and Homebrew cask.
   Never substitute a QA artifact digest for the public release checksum.
2. Update the install FAQ, this record and the release values in
   `check-install.mjs`, `check-launch.mjs`, `check-deployed.mjs` and
   `check-release-drift.mjs`.
3. Run `npm run quality` and `npm run check:release`. Check the pairing guide
   and privacy links in the preview. Run `npm run check:deployed` after launch.
4. Check the invitation without signing in. Confirm that Apple shows Foil
   Dictation and offers “View in TestFlight” on iPhone. If the link changes,
   update the website, both check scripts and the GitHub READMEs together.

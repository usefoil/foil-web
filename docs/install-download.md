# Foil Install And Download Trust

This document records the launch install surface that `foil.neonwatty.com`
points people toward. The legacy `sayfoil.com` domain redirects to the same
path on the canonical subdomain.

## Current Public Release

Verified on December 22, 2026:

- Release repo: `usefoil/foil`
- Latest release: `v1.16.2`
- Release name: `Foil 1.16.2`
- Published: December 14, 2026
- DMG asset: `Foil-1.16.2-macos.dmg`
- DMG size from GitHub API: `26106585` bytes
- DMG SHA-256: `f37ce003c47ce40cfb6d5ea7b19079e912e0c2b4de3d85bc1c85caedd82bfcb9`
- Checksum asset:
  `https://github.com/usefoil/foil/releases/download/v1.16.2/Foil-1.16.2-macos.dmg.sha256`

The landing page links users to GitHub Releases for manual downloads and shows
the shortened SHA-256 fingerprint `f37ce003...82bfcb9`.

## Homebrew Cask

Verified on December 22, 2026:

- Tap repo: `mean-weasel/homebrew-foil`
- Cask path: `Casks/foil.rb`
- Install command:

```sh
brew tap mean-weasel/foil https://github.com/mean-weasel/homebrew-foil
brew install --cask foil
```

- Cask version: `1.16.2`
- Cask SHA-256:
  `f37ce003c47ce40cfb6d5ea7b19079e912e0c2b4de3d85bc1c85caedd82bfcb9`
- Cask URL:
  `https://github.com/usefoil/foil/releases/download/v1.16.2/Foil-1.16.2-macos.dmg`.

The download was verified with `curl -ILs` and the final response returned
HTTP 200 with `content-disposition: attachment; filename=Foil-1.16.2-macos.dmg`
and `content-length: 26106585`.

## Copy Guardrails

- Keep Homebrew as the primary install path while the cask is current.
- Keep the manual DMG path available for users who prefer direct GitHub
  downloads.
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

Keep the iPhone section marked private. The Mac release and the iPhone
invitation are separate. A Mac download alone does not grant beta access.

1. Verify the published 1.17.0 DMG, checksum, update feed and Homebrew cask.
   Never substitute a QA artifact digest for the public release checksum.
2. Update the install FAQ, this record and the release values in
   `check-install.mjs`, `check-launch.mjs`, `check-deployed.mjs` and
   `check-release-drift.mjs`. Remove the old-version warning from the iPhone
   section once the public Mac download includes pairing.
3. Run `npm run quality` and `npm run check:release`. Check the pairing guide
   and privacy links in the preview. Run `npm run check:deployed` after launch.
4. Keep invitations private. Only add a join link and update its guard in
   `check-install.mjs` if a public beta is approved and a working link exists.

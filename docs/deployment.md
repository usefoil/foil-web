# Foil Web Deployment

Foil web deploys to Vercel from the GitHub repository `usefoil/foil-web`.

## Vercel Project

- Vercel project: `jermwatts-projects/foil-web`
- Canonical production domain: `https://foil.neonwatty.com`
- Redirect-only legacy domains: `https://sayfoil.com` and `https://www.sayfoil.com`
- Build command: `npm run build`
- Output directory: `dist`
- Git repository: `usefoil/foil-web`

The project is connected to GitHub through the Vercel GitHub app with access to
the `usefoil/foil-web` repository.

Pull requests should receive Vercel preview deployments through the Git
connection. If preview deployment protection is enabled, unauthenticated smoke
checks against the preview URL can return HTTP 401 even when the Vercel status is
ready. In that case, use the Vercel check status and build logs as the preview
receipt, or configure an approved preview bypass before running external smoke.

## Production Environment

Production Vercel environment variables currently include:

- `SITE_URL=https://foil.neonwatty.com`
- `FOIL_ANALYTICS_ENV=production`
- `POSTHOG_HOST=https://us.i.posthog.com`
- `POSTHOG_KEY`, set in Vercel and not committed to the repo

Sentry browser error monitoring is intentionally deferred for the current web
launch. It remains disabled unless these values are configured in the desired
Vercel environment during a future deliberate activation:

- `SENTRY_DSN`
- `SENTRY_ENVIRONMENT`
- `SENTRY_RELEASE`

## Verification

Run local launch checks before merging:

```sh
npm run check:launch
```

## Refresh the website imagery

Use isolated, synthetic content for every app capture. Do not include personal transcripts, active invitations, real confirmation codes, host addresses, credentials or recordings. Check that the public Mac release and TestFlight build support the UI before publishing. Record the source revision and checksum when a screenshot changes.

- The [appearance receipt](../assets/appearance/receipt.json) covers the dictation example, four static iPhone themes and the Mac menu. The hero uses one animated diagram with a still version for reduced motion and visitors without JavaScript. Keep the same scale, crop and sample text between appearances. System is available on Mac and iPhone. iPad adapts Ink to the device appearance.
- The [Mac receipt](../assets/screenshots/receipt.json) covers Home, the Transcription FAQ and the Mac pairing views. Use the release source tree with a temporary store and the snapshot initializer. Render at 2× with a synthetic offline model and no connected phones. Start with the app repository’s `scripts/render-theme-samples.sh` for the standard views. Use isolated settings fixtures for the additional panes. The invitation and confirmation screens must never use a live connection.
- The [iPhone receipt](../assets/iphone/receipt.json) identifies the simulator and the illustrated setup steps. Keep the same fictional name, model and comparison number on both devices. Inspect the highlights, accessible names, enlarged links, and steps to open Keyboard setup from History. Verify the system keyboard chooser and access instructions separately from the app screens.
- The [social card](../marketing/social-card/index.html) uses an illustrated editor around a captured keyboard. Check the [shared image](../assets/foil-social-card-receipt.json) at 1200 × 630. Keep the homepage, guide, blog and privacy metadata current.
- Follow [the walkthrough instructions](../marketing/hero-animation/README.md) to regenerate the silent MP4, WebM, poster and receipt together. Verify the phone-to-Mac round trip and desktop dictation as distinct flows. Check playback, pause, captions in the artwork, the text summary, focus return and reduced motion.

Update cache versions when replacing existing files. Run `npm run quality` and `npm run check:release` locally, then check both desktop and small phone previews in light and dark mode with JavaScript on and off.

## Production checks

Run strict production smoke after a production deploy:

```sh
EXPECT_POSTHOG=1 EXPECTED_ANALYTICS_ENV=production SMOKE_URL=https://foil.neonwatty.com SITE_URL=https://foil.neonwatty.com npm run check:deployed
```

The strict production smoke proves the live launch page inventory, canonical
URLs, `og:url` values, sitemap/robots parity, local asset references,
conversion event hooks, install/privacy/blog/Supabase launch surfaces, the
absence of stale GitHub Pages canonicals or unsupported bridge availability
claims, and deployed PostHog analytics config. After Sentry is intentionally
configured, add `EXPECT_SENTRY=1` to the same command to assert the deployed
public Sentry config and privacy disclosure.

The `Launch Smoke` GitHub Actions workflow also supports a manual dispatch for
deployed smoke. Use:

- `smoke_url=https://foil.neonwatty.com`
- `site_url=https://foil.neonwatty.com`
- `expect_posthog=true`
- `expected_analytics_env=production`
- `expect_sentry=false` unless production Sentry is intentionally configured

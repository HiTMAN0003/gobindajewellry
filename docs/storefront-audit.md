# Gobinda Jewellers storefront review

26 December 2026 · [Original source](https://github.com/HiTMAN0003/gobindajewellry/commit/d691bb80298acbba6bd2ff2aaa99e095b3173958) · [Implementation](https://github.com/HiTMAN0003/gobindajewellry/commit/d69f055f7a7e0891b7400efbda784f5e3402d113)

The largest measured saving came from serving appropriately sized photos. The most important reliability change was separating public reads from database setup. A customer opening the gallery could previously trigger inserts, including reintroducing sample pieces after the last real piece was removed.

## Results on local production builds

| Measurement | Original | Revised | Change |
| --- | ---: | ---: | ---: |
| Initial static files on a 360 × 640 viewport | 5,593,854 B | 882,183 B | 84.2% smaller |
| Initial static files on a 1440 × 810 viewport | 5,996,807 B | 998,279 B | 83.4% smaller |
| Mobile images | 5,015,086 B | 362,994 B | 92.8% smaller |
| Desktop images | 5,418,039 B | 479,090 B | 91.2% smaller |
| Initial JavaScript | 518,065 B | 398,032 B | 23.2% smaller |
| Initial CSS | 60,703 B | 61,449 B | 746 B larger |
| Local fonts | 0 B | 59,708 B | Replaces remote font requests |
| Public catalogue SQL statements on first read of populated store | 20 | 1 | 19 fewer |
| Public catalogue SQL statements on repeat reads | 4 | 1 | 3 fewer |
| Schema statements on first media read | 17 | 0 | Removed from request handling |
| Automated accessibility findings by affected node, mobile / desktop | 20 / 19 | 0 / 0 | All observed findings cleared |
| Clean install, packages added on Linux | 449 | 344 | 105 fewer |

**What was measured.** Three fresh Chromium contexts per width, using a local production preview with 15 sample pieces, no scrolling, the service worker disabled and external traffic stubbed. The table uses the median sum of unique first-party static build files requested through 2.1 seconds after page load. Sizes are uncompressed bytes on disk. HTML, API traffic, third-party resources, network overhead and repeat visits are excluded. The original mobile result varied from about 4.81 to 6.31 MB with the initial selection. The missing PGlite runtime files were copied into the original build output for local measurement. Its source was unchanged. The new build handles this step automatically when there is no database URL.

**Latency.** A local test with 300 synthetic products and 15 searches took 4,875.88 ms before and 56.62 ms after, median of five batches after warm-up on the same host. Timing on shared machines varies considerably. The benchmark measures search computation only. The SQL comparison used an in-memory, migrated PostgreSQL database with existing products, eight categories, profile and populated rates. The original cold read attempted two inserts even with those rows present. Query counts indicate the database work saved, without implying a particular time saving on Neon.

The original client build also contained 16,778,719 bytes of database data and WebAssembly files. The revised client output contains none of these files. They were absent from the observed first page requests, so the table gives no extra credit for this change.

## Live deployment observations

- GitHub reported a successful [Vercel deployment for the original commit](https://vercel.com/hi-tman-s-projects/gobindajewellry/BisPuJsmVxHGpcBH5pACiRy2iuW8) on 9 November 2026.
- The apex domain returned HTTP 308 to [www.gobindajewels.in](https://www.gobindajewels.in/). The follow-up homepage request timed out from the test environment. That single observation does not establish an outage. No further dynamic homepage probes were made after finding the cold-start write path.
- The public service worker on the custom domain and [Vercel alias](https://gobindajewellry.vercel.app/sw.js) matched the 2,392-byte original. Public checks of the manifest, iOS install instructions and first banner returned HTTP 200. The banner matched the 752,156-byte repository file.
- No production deployment, authenticated Studio actions, live migration, restore, upload, message or deliberate live data change was made. Production request logs, private Vercel analytics, field Core Web Vitals and the live database were outside the measurements.

## Findings and changes

| Area | What was wrong | What changed |
| --- | --- | --- |
| Catalogue | Initial browsing ran setup, category lookups and write attempts. The rates, profile, categories and pieces came from separate reads. | One read returns a consistent snapshot. A fresh installation can show defaults without writes. Existing empty catalogues stay empty. Migrations own the schema and initial persistence is isolated behind Studio authorization. |
| Images | Full photos were requested before they were needed. Storage redirects and body reads added latency. The viewer could flash blank while decoding. | Generate responsive WebP variants of bundled photos, load nearby cards progressively and use existing public object thumbnails when available. Keep the preview until the main photo decodes. Original image URLs and the database-backed media route remain supported. |
| Search and browsing | Repeated normalization and fuzzy matching were expensive. Hindi vowel marks, keyboard suggestions and combined filters were unreliable. | Cache normalized product terms, bound fuzzy work, preserve Hindi spelling, support keyboard selection and make metal, audience, category and search work together. Pin recent pieces and keep the remaining browsing order stable within a week. |
| Mobile and accessibility | Hidden navigation contained focusable controls. Dialogs, Back, long labels, motion and contrast needed attention. | Use native dialogs, restore focus, handle viewer and menu history, add zoom and slideshow controls, respect reduced motion and support small screens. Keep WhatsApp links tied to the selected item and photo. |
| Installation and offline use | The install prompt blocked browsing. A cached homepage could hide fresh prices while online. | Offer installation inline. Refresh the homepage from the network first, warn when offline, limit static cache entries and bypass Studio, auth, install pages and API routes. |
| Studio | Uploading multiple banners could discard earlier selections. Reordering, deletion and restored form state could disagree with the server. | Decode each uploaded photo once when possible, save successful selections together, persist ordering, update recent pieces, reset restored forms and surface errors. |
| Data integrity | Category edits and restores could leave a partially changed catalogue. Restored image objects could overwrite originals before SQL succeeded. | Validate archive entries, sizes, duplicate IDs and media references. Write restored objects to fresh keys, then commit database changes in one transaction. Category moves and renames also use transactions. |
| Maintenance | The browser build included server database artifacts. Unused dependencies and template assumptions obscured failures. | Separate server-only code, defer Studio and embedded-preview code, remove unused dependencies and isolate generic tests from the shop identity. |

## Verification

- The original script suite passed 178 of 196 tests. The 18 failures came from generic title, share image, install manifest, authentication and migration expectations. Generic metadata tests now use an empty fixture where appropriate. Project checks cover the actual store name and manifest identity, enabled auth default, environment overrides and migration list.
- The revised suite passed 200 script tests and 53 TypeScript tests with no skips. Checks include corrupt archives, missing references, transaction rollback, legacy media, object redirects, empty catalogues, service worker caching, Hindi search, filters, share links and deterministic order. Lint, TypeScript and the production build passed.
- Chromium checked widths of 320, 360, 390, 768, 1024 and 1440 CSS pixels. Scenarios included menu focus and Back, reduced motion, keyboard search, delayed photo loading, zoom, related items, pagination, combined filters, deep links and anonymous Studio redirection to login. WhatsApp links were inspected without sending messages.
- A separate local Chromium session with the real service worker enabled cached one homepage and 20 assets. After disconnecting, reload returned the cached page, the offline warning appeared, the silver filter returned five pieces and reconnecting cleared the warning.
- axe-core checked the homepage against WCAG 2.0 and 2.1 A and AA rules at 360 and 1440 pixels. The original findings included contrast, invalid ARIA, list structure and hidden focusable elements. Automated checks cover a subset of accessibility requirements.

## Reproduce in an isolated checkout

Use Node 24 and npm in a checkout with no production credentials or local environment files. Run the preview in one terminal and the browser tests in another. The test harness accepts `CHROMIUM_PATH` for an existing Chromium installation and `LOCAL_PORT` for a different loopback port.

~~~sh
npm ci
npm run typecheck
npm run lint
npm test
npm run benchmark:search
npm run build:check
npm run preview -- --port 8081
~~~

~~~sh
npx playwright install chromium
npm run test:browser
npm run benchmark:storefront
~~~

For the original search comparison, use `npm run benchmark:search -- ../before/src/lib/smart-search.ts` with the original commit checked out in `../before`. To measure another local build, set `STATIC_ROOT` to its `.vercel/output/static` directory and point `LOCAL_PORT` at its preview. The regular `npm run build` also runs the project migrator if a database URL is present.

## Before release

The review branch disables automatic Vercel Git deployments only for `perf/storefront-20261226`. The approved release sets Vercel’s build command to `npm run build:check` so it skips the migrator. Future schema changes require a separate migration step. No SQL migration files or environment settings were changed.

1. Check a staging copy with the same migration history and a separate object bucket. Verify sign-in, owner and member permissions, multiple-photo uploads, category moves and a full backup round trip. The existing restore upload limit is 40 MB. Failed restores can leave newly staged objects without references. Clean them only after verifying that no catalogue uses them.
2. Confirm the intended silver rate unit. The existing field is called `silverPerKg` but both the editor and public site label it per tola. The label and stored values were preserved to avoid an unapproved pricing change.
3. Check a physical iPhone and installed Android PWA on a slow connection. Verify offline messaging, image transitions and Back with a real customer journey. OAuth, device-specific behavior and third-party services were not exercised end to end.
4. Check the trusted client IP configuration in staging. Better Auth used its shared rate-limit bucket on loopback, where no proxy client IP was present. Production behavior remains unverified.
5. After an approved release, compare Vercel response times, LCP, INP and layout shifts under the same geography and network conditions, including the real image mix and both cold and repeat visits.

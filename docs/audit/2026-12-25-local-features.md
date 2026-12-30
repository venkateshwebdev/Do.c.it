# Local device features — 25 December 2026

Implemented local reminder planning/delivery adapters, native section biometrics, three launcher widgets, and recap/activity PNG cards. Usage and development-build setup are in [LOCAL_FEATURES.md](../LOCAL_FEATURES.md).

## Completed checks

- `npm run lint` — passed, no errors or warnings.
- `npm run typecheck` — passed.
- `npm test` — 67 tests passed. New coverage includes grouped reminders, cancellation eligibility, non-replay, permissions/preferences parsing, private data projections and route gates, workout deduplication, future-record exclusion, escaped share artwork, widget redaction, deadline time zones/DST, and in-app deadlines after notification delivery.
- `npx expo-doctor` — 20/20 checks passed after aligning six existing SDK patch versions with Expo SDK 58.
- `npx expo export --platform all --output-dir /tmp/docit-local-features-final` — Android, iOS, web, and server-rendering bundles passed.
- `npx expo config --type prebuild --json` — plugin configuration resolved, including the generated widget extension configuration. No native project directories were hand-created.
- Expo Widgets' `build-layout-registry.mjs` — passed separately for iOS and Android. Each registry contains DocitToday, DocitFocus, and DocitMilestone with a compiled layout and neutral initial props.
- `git diff --check` — passed.

## Preview checks

Viewed the live local web app in a dedicated Chrome tab. Checked the Your story page, Midnight/Post controls, widget previews, and Settings' device-feature controls on web. Mobile device emulation at 440 × 956 exposed the expected widget content and mobile navigation. The verification tab was closed afterward; existing user records were not edited.

Rendered the card artwork independently to inspect Story and Post spacing. These are **synthetic design fixtures**, not user progress and not data shipped in the app:

- [Signal Story SVG](2026-12-25-local-features/signal-story-fixture.svg)
- [Midnight Post PNG](2026-12-25-local-features/midnight-post-fixture.png)
- [Paper Story SVG](2026-12-25-local-features/paper-story-fixture.svg)

## Device verification still required

Bundling and registry compilation do not verify OS delivery, biometric prompts, native view capture/share sheets, or real launcher rendering. No EAS build or physical-device installation was performed for these new native modules. Use the development profiles and device checklist in [LOCAL_FEATURES.md](../LOCAL_FEATURES.md) before release.

Local section locks guard app access and redact shared UI; they do not encrypt the workspace database or exported backups. Remote APNs/FCM delivery remains unconfigured, as requested.

# Theme and logging checks — 25 December 2026

The Activities Gym card and muscle atlas now follow the device theme, including the actual GL clear colour and model material. Quick log and tracker-session forms share numeric fields, a fixed Save footer, and accessible validation. Quick log has a dedicated entry-type picker and duration/water presets.

## Verification

- `npx expo lint`, `npx tsc --noEmit`, and all 45 domain tests passed.
- `npx expo export --platform all --output-dir /tmp/docit-theme-logging-export` passed for Android, iOS, and web.
- Browser interaction checks saved each of the seven log types and verified persistence after reload. Checked required titles, positive amounts, duration presets, category/space choices, notes, mood, gaming results, and draft retention when returning from the type picker.
- Custom Cricket logging preserved 45 minutes, zero runs, text overs `4.2`, and notes. Empty required duration showed validation without saving.
- Quick log, type selection, expanded details, and custom-session forms had no horizontal overflow at 320, 390, or 768 px. Save remained visible while the form body scrolled.
- Android emulator and browser both retained the selected Lats target and back camera while switching light → dark → light. Screenshot pixels inside the GL surface were `#F6F6F7` in light mode and `#0C0C0E` in dark mode.
- No browser runtime exceptions during the completed interaction checks.

Browser checks used isolated local storage and restored its exact original contents afterward. Android tests used unsaved drafts; its stored JSON still matched the original SHA-256 `bf1561dedaa44e265f243c9d362a1d310b26b3d1825884777b76a540ab92c6e4`, with no entries, workouts, or custom trackers added.

Native iOS interaction was not tested; the iOS production export passed. This is a targeted theme/logging audit, not a new audit of every unrelated screen.

## Evidence

Screenshots and check results are in [the evidence folder](2026-12-25-theme-logging/):

- [Activities in light mode](2026-12-25-theme-logging/android-activities-light.png)
- [Atlas in light mode](2026-12-25-theme-logging/android-atlas-light.png) and [dark mode](2026-12-25-theme-logging/android-atlas-dark.png)
- [Android log form](2026-12-25-theme-logging/android-log-light.png)
- [Entry-type picker](2026-12-25-theme-logging/android-log-types.png)
- [Dark log form](2026-12-25-theme-logging/web-log-dark.png)
- [Custom Cricket session](2026-12-25-theme-logging/web-cricket-log.png)

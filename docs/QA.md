# Mobile UI verification

Checked on 22 December 2026 using Expo SDK 58 and Expo Go 58.0.7 on an Android API 35 emulator. ADB screenshots and UI interactions were used with the owner's permission.

## Android checks

- Opened Today, Activities, Gym, Habits, Money, Timeline, Focus, Journal, Goals, Gaming, Insights, Trackers, Copilot, Settings, More, and tab customization.
- Checked light and dark appearance, including the real Expo Router native tab bar and system status bar.
- Inspected layouts at approximately 411 dp and 320 dp widths. Checked Today, Gym, and Settings at 130% text size; narrow summaries and gym navigation adapt when text needs more room.
- Created a habit, completed it, and checked its week/streak display.
- Added Swimming, saved a 30-minute session without optional distance/laps, and checked its history.
- Started a gym workout, entered 20 kg × 10 reps, completed one set, and finished it. History showed one completed set and 200 kg volume.
- Saved a ₹100 expense using the numeric keyboard. The sheet resized above the keyboard. The entry survived force-stopping and reopening Expo Go.
- Reordered pinned tabs, saved, and confirmed the native bar reflected the new order. This initial four-favorite layout was subsequently replaced by the fixed center Log layout documented below.
- Cleared all QA records through Settings. Confirmed the fresh-start screen and zero entries, workouts, and habits; restored the default tab order and display settings.

## Automated checks

- `npx expo lint`
- `npx tsc --noEmit`
- `npm test`: 21 passing domain tests, including the fixed center Log position, favorite replacement, legacy sport icons, the one-time personal workspace reset, preservation of new v3 records, and deliberate legacy backup imports.
- `npx expo export --platform all --output-dir dist`: Android, iOS, and web exports passed.
- `git diff --check`

The iOS bundle was exported, but this pass did not run an iOS simulator or physical device. File sharing/picking, screen readers, release-build splash screens, and very large datasets still need device release testing. Expo Go's floating Tools button is development UI, not part of Doc.it.

## Final empty workspace

[Android light mode](screenshots/android-light.png) · [Android dark mode](screenshots/android-dark.png)

## Compact section headers

Moved mobile section headings into the app bar, replacing the logo and removing the repeated content headings. Kept descriptions, page actions, and smaller icons. Today’s date and Settings shortcut now share its app bar. The desktop wordmark stays in the sidebar.

Checked Today, Activities, Gym, and Your tabs on Android, including dark mode at 320 dp width with 130% text size. Titles and controls remain aligned without overlap. Restored the emulator’s original display size and text scale afterward. Lint, typecheck, formatting, and `git diff --check` passed for this update.

[Compact Today, light](screenshots/compact-home-light.png) · [Compact Activities, light](screenshots/compact-activities-light.png) · [Compact Activities, narrow dark](screenshots/compact-activities-narrow.png)

## Shared outline icons and subtitles

Section subtitles now join their titles in the app bar, retaining Today’s 22/11 title/date typography. Verified Today, Activities, and Money in light mode, and Gym/tab customization at 320 dp width with 130% text in dark mode. Tab preview and native tabs now use the app’s outline artwork, with a house for Today.

This earlier pass validated 48 SVG masters and 144 native density exports. Its 10 dp tab size and replacement outline home were superseded by the 24 dp icons and original home asset below. Native tab navigation and the hidden-label preference are preserved. No personal records were added or reset.

Lint, typecheck, and Android/iOS/web exports passed. iOS was bundle-checked, not run on a device. See [ICONS.md](ICONS.md) for size/stroke controls and asset regeneration.

[Today with outline home icon](screenshots/svg-home-light.png) · [Title and subtitle together](screenshots/svg-activities-light.png)

## Compact activity and workout actions

Removed the large Add activity and Start/Resume workout rows below the page headers. Activities uses the existing header plus icon; Gym uses a play icon. Verified on Android that both icons open their setup sheets and Today retains Quick log after navigating back. Closed both sheets without saving records. Lint, typecheck, formatting, and `git diff --check` passed.

[Activities](screenshots/clean-activities-top.png) · [Gym](screenshots/clean-gym-top.png)

## Original home, sport assets, and fixed center Log

Restored the supplied `assets/images/tabIcons/home.png` and its density variants. Tab glyphs and sport-row artwork are now 24 dp. Added dedicated shuttlecock, cricket bat and ball, swimmer, runner, bicycle, tennis racket, and football assets. All 56 SVG masters and 168 density exports were regenerated; the native home mapping uses the supplied image directly.

The native bar has five stable positions: favorite, favorite, Log, favorite, More. Log and More cannot be removed or reordered. The center Log opens the logging sheet without switching the selected section. Three favorites can be replaced, renamed, or reordered; remaining sections stay accessible through More. Legacy tab preferences and backups remain readable.

On Android, verified the original home asset and sport icons in light and dark modes, opened and cancelled the center logging sheet in both themes, reordered/saved favorites, confirmed Log stayed centered and worked, and restored the original favorite order. The Log accessibility item remained enabled and clickable. No personal records were created or cleared.

Lint, typecheck, all 16 domain tests, Android/iOS/web exports, and `git diff --check` passed. iOS was bundle-checked, not device-tested.

[Original home and center Log](screenshots/fixed-log-home.png) · [Sport assets](screenshots/sport-assets-activities.png) · [Tab customization](screenshots/fixed-log-customizer.png) · [Logging sheet](screenshots/center-log-open.png) · [Dark sport icons](screenshots/sport-assets-dark.png)

## Custom gym exercises and splits

Added an empty-workout option, editable custom exercise definitions, reusable split editing, preset customization, and saving a live session as a split. The catalog includes actual push-ups/pull-ups and other bodyweight movements; timed holds use seconds. Historical Lat pulldown and Weighted crunch IDs keep their original meanings.

Android verification created a temporary custom bodyweight exercise, built a split with push-ups, a plank, and that custom exercise, changed push-ups to two sets of 12, reordered the plank, and saved. Starting the split preserved its order and all eight set targets. Completed one 12-rep bodyweight set and one 30-second plank, then checked the finished history and timeline summary. External weight volume remained zero. Force-stopped and reopened the app, then reopened the saved session to verify persistence. Fixed the sheet transition so opening the exercise picker from a long split resets its scroll position and keeps search visible.

Lint, typecheck, 21 domain tests, Android/iOS/web exports, formatting, and `git diff --check` passed. Tests cover older-v3 upgrades without data loss, custom exercise/split backup round trips, independent session snapshots, bodyweight/time units, free workouts, session-to-split extraction, and invalid references/templates. iOS was bundle-checked, not device-tested.

[Split builder](screenshots/gym-custom-split-builder.png) · [Custom and preset splits](screenshots/gym-custom-splits.png) · [Bodyweight and timed sets](screenshots/gym-custom-timed-set.png) · [Completed session](screenshots/gym-custom-history.png)

The exact pre-test workspace snapshot was restored after device verification. Temporary QA exercises, splits, workouts, and timeline entries were removed; original preferences and unrelated data were preserved.

## Dot calendar and daily checklist

Checked on 24 December 2026 using the same Android API 35 emulator and Expo Go 58.0.7. Added a temporary daily habit and a daily goal through the app. The sheet showed 0/2, then a half-filled dot at 1/2, and a full red dot at 2/2. Undoing the habit returned the dot to partial; checking it again restored completion. Inspected the month and year layouts. Force-stopped the app and verified that the daily goal, habit completion, and day snapshot were saved together in local storage.

The new domain tests cover combined completion, excluding habits for an individual day, empty days, future planning guards, historical snapshots after habit edits/deletion, leap years and local-date/DST arithmetic, streak gaps, older-backup compatibility, and malformed calendar imports. All 27 domain tests, lint, typecheck, and Android/iOS/web exports passed. iOS was bundle-checked, not device-tested.

After reopening, Today showed the filled dot and a one-day streak; opening its checklist restored both completed items. The exact original workspace was restored after testing, removing the temporary habit and daily goal while preserving preferences and all unrelated data.

Verified the year view in both system light and dark appearance. Restored the emulator to its original light appearance afterward.

[Today preview](screenshots/calendar-home-complete.png) · [Completed checklist](screenshots/calendar-complete-clean.png) · [Month view](screenshots/calendar-filled-month.png) · [Year view](screenshots/calendar-year-light.png) · [Dark appearance](screenshots/calendar-year-dark.png)

## Days left

Added shared profile setup, a chosen lifespan capped at 88 years, live countdown totals, elapsed-day statistics, and a year browser with red dots for completed dates. The feature starts unconfigured and is available from More, Settings, and native favorite-tab customization. It is explicitly a personal horizon rather than a mortality prediction.

Android verification on 24 December 2026 rejected February 29, 2001 and a lifespan of 89. Saved a temporary February 29, 2000 birthday with an 88-year horizon, then inspected the countdown, current-year red dots/today outline, birth year, and final partial year. Verified light/dark appearance and that saving ordinary Settings preferences preserves the birthday/horizon. Device verification used the existing authorized ADB workflow.

All 32 domain tests, lint, typecheck, formatting, and Android/iOS/web exports passed. New tests cover the exact 90-year birthday-entry boundary, impossible/future birthdays, the 88-year cap, leap anniversaries, timestamp-derived totals, zero-clamping, local-date/DST counting, dot bounds, profile backup round trips, and validation after aging past the input window. iOS was bundle-checked, not device-tested.

[Countdown](screenshots/days-left-countdown.png) · [Elapsed days](screenshots/days-left-dots.png) · [Dark appearance](screenshots/days-left-dark-dots.png) · [Horizon year](screenshots/days-left-future-dots.png)

Force-stopped and reopened the app; the saved birthday and 88-year horizon reappeared, and the remaining-seconds value had advanced with real elapsed time. Android UI hierarchy dumping can time out while the live text changes; screenshots and the saved profile were also inspected directly.

Restored the exact pre-test workspace snapshot and the original light appearance. The temporary birthday and horizon were removed; original preferences and unrelated records were preserved.

## Global command palette and activity headers — 24 December 2026

Cricket, Swimming, Badminton, and custom trackers share compact Log/Edit header actions. The redundant “All activities”/“All custom trackers” link is removed. Android verification confirmed that an unpinned Cricket screen has one shell back button, while the pinned native tab has none. The header + opens the detailed sport form. The permanent center Log still opens QuickLog without changing the selected tab.

Global search was verified on Android for “time left” → Days left, “create habit” → the new habit form in its pinned tab, and repeated “log cricket” commands → the detailed sport form in its pinned tab. Web checks in an isolated headless Chrome profile covered Ctrl+K and Cmd+K, alias lookup, arrows/Enter navigation, Escape dismissal, empty results, repeat habit-form actions, and opening the expense log. No runtime exceptions were observed in those web checks.

All 35 domain tests, lint, typecheck, and Android/iOS/web exports passed. New tests cover destination coverage, aliases/normalization, renamed tabs, dynamic tracker actions, record notes, category filters, pinned action routes, and preserving workspace data while constructing/searching the catalog. iOS was bundle-checked; native modal dismissal remains to be device-tested there.

[Compact pinned Cricket screen](screenshots/cricket-pinned-compact.png)

The temporary Cricket definition and pin were removed after testing. The exact pre-test local snapshot was restored and verified; no sessions or other progress were created.

## Countdown placement and full interaction audit — 24 December 2026

Added reusable life/goal/custom countdowns, page-local placement and order, and a virtualized scrolling timeline. Past dot-calendar days now open in review mode. Fixed responsive spacing, large-text workout inputs and Insights cards, dark startup hydration, income transaction amounts, tab-label editing, and command search while typing or switching forms.

[The section-by-section audit](audit/2026-12-24.md) records the clicked flows, screenshots, limitations and cleanup. Covered all 18 destinations, 72 populated responsive layouts (320/390/768/1280), Android navigation and native controls, small-phone accessibility text, tablet dark appearance, native backup chooser cancellation, and browser backup restore. Final lint, typecheck, **41 tests** and Android/iOS/web exports passed. Native iOS remains untested on a device.

Restored the original native workspace and display settings and cleared isolated browser QA records. No dummy progress remains in the app.

## 25 December — square UI and real 3D anatomy

The later [anatomy and square-interface audit](audit/2026-12-25-anatomy.md) replaces the earlier SVG and rounded-card design. It records native Android interaction checks, 72 responsive layouts, dark/reduced-motion checks, 44 passing tests, and production exports for all platforms.

## Search page and navigation consistency — 25 December 2026

Calendar Month/Year, Gym sections, and Search filters share one underline tab component. Search is a regular `/search` route with a virtualized result list, category tabs, a clear-query action, and the existing form/navigation destinations. All includes saved records even with an empty query. Cmd/Ctrl+K opens or focuses this page; arrow keys and Enter operate results while its input is focused. Money keeps the current-month calendar icon mounted between its navigation arrows; narrow layouts keep those controls in their own row.

Validation: Expo lint, TypeScript, all 54 domain tests, and Android/iOS/web exports passed. The existing search regression test now verifies that empty All results include the complete catalog. The browser automation host was unavailable, so rendered layouts, keyboard interactions, and native device behavior were not visually verified in this pass.

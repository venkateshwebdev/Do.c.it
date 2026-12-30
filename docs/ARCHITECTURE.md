# Architecture and future backend

## Code map

| Location                          | Responsibility                                                                        |
| --------------------------------- | ------------------------------------------------------------------------------------- |
| `src/app/`                        | Thin Expo Router route entry points, including `tracker/[id]`                         |
| `src/features/`                   | Feature screens and their form state                                                  |
| `src/components/life/ui.tsx`      | Typography, inputs, buttons, dialogs, cards, and layout primitives                    |
| `src/components/life/shell.tsx`   | Responsive navigation, search, quick log, error feedback, and persistent timer bar    |
| `src/components/life/charts.tsx`  | SVG ring, line, and bar charts                                                        |
| `src/data/types.ts`               | Versioned domain schema and stable entity IDs                                         |
| `src/data/actions.ts`             | Pure habit/timer transitions, independently tested                                    |
| `src/data/calendar.ts`            | Local calendar dates, combined completion, daily goals, habit snapshots, and streaks  |
| `src/data/store.tsx`              | Application state, serialized persistence, hydration, midnight refresh, notifications |
| `src/data/repository.ts`          | `LifeRepository` contract and persistence integration seam                            |
| `src/data/storage.ts` / `.web.ts` | Native SQLite KV / browser localStorage adapters                                      |
| `src/data/validation.ts`          | Nested import validation and schema-version enforcement                               |
| `src/lib/copilot.ts`              | `CopilotService` contract and deterministic offline implementation                    |
| `src/lib/backup.ts` / `.web.ts`   | Native and web file export/import                                                     |
| `tests/domain.test.mjs`           | Node tests of the actual TypeScript domain modules                                    |

## Data model

`LifeState.version = 3`. Entries use a discriminated `kind`, a space, an ISO timestamp, and optional duration (integer seconds), amount, notes, category, mood, tracker reference, and field values. Display uses the device's local date/time; timestamps remain ISO instants. Money is presently a single display currency and ordinary decimal amounts, not a financial ledger.

Habits store completion dates as local `YYYY-MM-DD` strings. Goals store manual numeric progress, target, units, and deadline. Workouts contain a session timestamp and sets linked to stable exercise IDs. Only completed sets contribute to volume and personal bests. `activeWorkoutId` restores in-progress sessions. Custom trackers define stable field IDs; editing labels preserves old values. Removing a tracker retains its existing entries in the timeline.

The focus timer persists an accumulated duration plus a wall-clock start. Pausing first accumulates elapsed time; resuming starts another interval. The display is calculated from timestamps instead of incrementing a counter, so leaving the app does not lose time. Finishing atomically clears the timer and appends one activity/game entry. Rest countdown is a convenience UI timer and is not persisted; it does not send background notifications.

## Local persistence

The repository stores one versioned snapshot at `docit:life:v1`. Native persistence uses the SDK-matched SQLite KV module. Web uses `localStorage`, avoiding SQLite WASM/SharedArrayBuffer configuration. Saves are serialized to avoid an older asynchronous save overwriting a newer one. Hydration finishes before interactive UI mounts. Save failures are shown; an export remains available. A malformed saved snapshot is never silently overwritten.

This first version deliberately favors an easy-to-inspect format. JSON snapshots and a single React context have practical size limits. Browser storage quotas vary (often only a few MB). Lists use bounded rendering/pagination where available, but the entire data set is currently loaded. Do not describe this version as unlimited storage or production-scale synchronization.

## Backend work — exact seams

Search for `BACKEND` comments. Do not add network calls directly to screens.

1. **Repository (`src/data/repository.ts`)**: implement `LifeRepository` using an authenticated sync layer, retaining local writes. Before large datasets, move native data to normalized SQLite tables (`entries`, `habits`, `habit_completions`, `goals`, `calendar_days`, `daily_goals`, `calendar_habits`, `exercises`, `workout_plans`, `workout_plan_items`, `workouts`, `workout_sets`, `trackers`, `tracker_fields`, `countdowns`, `countdown_placements`, `settings`), use an indexed web store, and expose paginated queries instead of full snapshots.
2. **Sync**: add `userId`, `createdAt`, `updatedAt`, revision, and tombstone metadata to entities. Queue idempotent mutations in a transactional outbox. Upload with stable IDs; merge by revision, with explicit conflict handling for edited notes and workout sets. Keep deletions as tombstones until all clients acknowledge them. Handle sign-out and account switching without mixing workspaces.
3. **Security**: enforce per-user authorization on every server query. Store service secrets on the server. Backups and local records currently contain plain personal data; do not claim encryption. Offer appropriate device protection and encrypted backup options when introducing sensitive production use.
4. **AI (`src/lib/copilot.ts`)**: replace the local `CopilotService` with a server endpoint. Use authenticated requests, rate limits, timeout/cancellation, and a structured tracker-proposal schema. Give the model only user-approved context. Validate proposed names, field types, IDs, and limits before applying them. Keep the existing review/add step. Never execute generated code and never ship provider API keys in `EXPO_PUBLIC_*` variables.
5. **Schema changes**: extend the existing v1 → v2 → v3 backup migrations for future versions; preserve backup compatibility and test every migration. Back up first, write the migrated data transactionally, then promote the version.
6. **Analytics**: move daily/monthly aggregates into indexed repository queries. Partition history by date; use virtualized lists and per-feature subscriptions as records grow. Do not send personal analytics to a service without an intentional opt-in design.
7. **Training/catalog**: sync custom exercises and workout plans with stable owner-scoped IDs. Keep old exercise references resolvable; imports validate references against built-in and custom libraries. Editing or deleting a plan must not mutate workout snapshots.

## Current product boundaries

- Copilot is a useful offline rule/template assistant, **not generative cloud AI**.
- No accounts, sync, bank connections, automatic health imports, background notifications, scheduled reminders, or deployment are configured.
- Water uses a 2.5 L display intention; it is a tracker, not personalized medical guidance.
- Goals are manually updated. Workout counts and savings do not silently change goal progress.
- Workout weights are kilograms. Currency changes relabel values; there is no exchange-rate conversion.
- Native builds are generated by Expo/CNG. Do not create or edit `ios/` and `android/` manually.

## Release verification

Run `npm run lint`, `npm run typecheck`, and `npm test`. Export all platforms to check Metro/SSR compatibility. Before shipping, run on physical iOS and Android devices for safe areas, keyboard handling, app background/foreground timer recovery, sharing/picker cancellation, storage errors, VoiceOver/TalkBack, and large datasets. Builds and distribution should use EAS under the project's existing Expo account configuration.

## Native tabs and activities

`src/app/_layout.tsx` owns the native Stack. `(tabs)/_layout.tsx` uses SDK 58's `expo-router/native-tabs`; web uses a separate root shell and Slot. The native navigator has three stable favorite slots, a fixed center Log action, and a permanent More tab. Its five positions are favorite 1, favorite 2, Log, favorite 3, More. `navigation.tabs` stores each slot's section or tracker ID plus an optional label. `src/data/navigation.ts` resolves links to pinned tabs, validates preferences, and handles ordering. Unpinned sections remain deep-linkable Stack screens.

Customization is a root Stack screen covering the tab navigator. Saving replaces/reorders three favorite destinations and returns to More; it never changes the five tab positions or their visibility. Legacy 1–4-pin snapshots remain valid: `visibleTabs` supplies three distinct visible favorites without deleting records. Unshown legacy favorites remain available in More. The Log trigger uses native `disabled` selection prevention plus its `tabPress` listener to open QuickLog while preserving the selected tab. SDK 58 emits prevented-selection taps; Android exposes the Log item as enabled and clickable for accessibility. The direct-link fallback redirects home. Saved workout/timer/entry data lives outside that navigator. Unsaved local form state may reset when tabs change. Removing a pinned tracker preserves tab count and substitutes an available section; its records remain in the timeline. iOS controls its system tab-bar appearance (including Liquid Glass on iOS 26); the app supplies red selection and icons.

Activities reuse the tracker schema with `category: activity` and optional `templateId`. Gym keeps its dedicated workout engine; Swimming, Badminton, and Cricket have editable templates. Fields support `required: false`; omitted optional values are not stored as zero. Activity duration fields in minutes contribute integer seconds to the shared timeline and Insights. Custom sports can define up to 20 numeric/text fields and be pinned independently.

The repository keeps the original `docit:life:v1` storage key for continuity. Backup import validates and migrates v1/v2 records to v3 while preserving IDs, fields, and entries. Local startup follows the owner-requested reset policy described below. New workspaces contain no activity definitions until the owner adds one. JSON export/import includes activity definitions and tab preferences. BACKEND: sync navigation preferences as per-user settings and preserve the same validation/migration behavior.

## Global commands

`data/commands.ts` builds one searchable catalog of routes, aliases, forms, templates, user trackers, renamed pins, entries, habits, and goals. Matching normalizes case/accents/spacing and ranks titles before aliases and record contents. Results use a virtualized list; input and filters stay visible. `components/life/commands.tsx` owns the single root command palette and QuickLog instance on each platform. The native center Log action and shell actions share this provider; preloaded tabs cannot register duplicate keyboard listeners. Web supports Cmd/Ctrl+K, arrows, Enter, and Escape. iOS waits for the search modal to dismiss before presenting a form.

Destinations go through `nativePath` to reuse pinned tabs. Form commands carry a unique request ID and are consumed by `useRouteCommand` only while their screen is focused; parameters are cleared to prevent replay on back navigation. Commands open forms and retain normal validation/save controls. Adding a feature requires adding its destination/action to the catalog and handling its intent in the feature, outside the route directory. BACKEND: the current catalog derives only from the local snapshot; a future remote record index should preserve access control, result IDs, and these command contracts without putting fetches in screens.

Tracker screens publish compact Log/Edit header actions instead of an oversized top button and redundant “All activities” link. The shell supplies a back button only for a pushed screen; pinned tracker roots have none.

## Personal workspace reset and appearance (v3)

The owner explicitly requested a completely fresh workspace. `hydrateWorkspace` resets stored v1/v2 snapshots to an empty v3 state once, replacing the old value at the same storage key. It does not retain a hidden copy of the dummy data. Newly created v3 records survive reloads. `parseBackup` is a separate path: deliberate imports migrate and preserve legacy records. Remove this personal reset policy before multi-user distribution. Production seed code now contains no demo records; regression fixtures live only in tests.

`components/life/theme.tsx` follows React Native `useColorScheme`, provides reactive semantic colors/styles, configures Expo Router's navigation theme, and updates system backgrounds/status bars. `userInterfaceStyle` is automatic. `surface` is distinct from literal white text on accent buttons. Each feature subscribes to the theme; no mutable global palette is used. Shared controls define tap targets, typography, safe-area-aware sheets, and wrapping headers.

## Custom gym exercises and splits

`src/data/fitness.ts` owns workout creation, set defaults, unit-aware summaries/progress, search, and reusable plan extraction. `components/life/gym-builder.tsx` provides the exercise form, searchable picker, split editor, and workout setup. Creation inside a picker stays within the same native sheet rather than stacking modals.

`customExercises` stores user-defined names, primary/secondary muscles, equipment, notes, and tracking type (`weighted`, `bodyweight`, or `timed`). `workoutPlans` stores named splits with notes and ordered exercise/set/weight/rep/seconds targets. Both collections start empty. The built-in catalog and split presets are suggestions, not logged data. Older v3 snapshots receive empty collections during parsing; existing records and preferences remain intact.

Sets snapshot their tracking type. Weighted movements use kg × reps; bodyweight movements use reps and optional external kg; timed movements use seconds. Volume counts completed external kg × reps only. Progress uses kg, reps, or seconds as appropriate. The tracking type of a custom exercise is locked once used in a plan or session; create a new variation for another unit. Names, muscles, equipment, and notes remain editable. Existing custom exercise records stay available for history references.

Legacy `pullup` and `plank` IDs retain their original Lat pulldown and Weighted crunch meanings. Actual Pull-up and Plank use new IDs, so old history is never relabeled. Starting a plan copies its targets into independent sets; later plan edits/deletion do not alter sessions. Free workouts start empty and accept any library or newly created movement. A running workout can be saved as a reusable split.

BACKEND: migrate these collections into owned exercise/plan/item tables, with server validation for reference integrity and matching unit rules. Preserve set snapshots and old catalog IDs during sync and catalog updates.

## Dot calendar and daily goals

`calendarDays` starts empty. Each record uses a local `YYYY-MM-DD` key, stable daily-goal IDs, an `includeHabits` preference (true by default), and an optional habit snapshot. Daily goals are separate from longer-term numeric goals. Progress combines the day's checklist and counted habits: no items is empty, some finished is partial, and every item finished is complete. Future dates support planning but cannot be completed early. The streak counts consecutive complete days, allowing today to remain unfinished until it ends.

All habit checkoffs use the same transition, whether they come from Today, Habits, or the calendar. Observed past days keep snapshots, including habit labels and completion, when habits are renamed, added, or deleted. Unrecorded past days with legacy completions are captured before habit edits. Future plans use the current habit list when their date arrives. Opening a date does not create a record. Users can correct historical checkoffs explicitly.

Date helpers use local noon and calendar arithmetic rather than UTC date parsing or fixed 24-hour offsets. The provider refreshes today's date at midnight and on app foregrounding. Backups validate real dates, unique IDs, booleans, and goal limits. Older v3 snapshots gain an empty calendar collection without clearing progress.

`components/life/dot-calendar.tsx` shares the Today preview, accessible day buttons, progress dots, and checklist sheet. `features/calendar.tsx` owns the month/year browser. Year tiles open their month; individual month dots open their day. The calendar is also available as a native favorite-tab destination.

BACKEND: store calendar days by owner and local date, daily goals by stable ID, and historical habit snapshots separately from the live habit catalog. Preserve this distinction during sync. Index owner/date and query the displayed year or month as history grows.

## What's left and shared profile basics

`profile.lifeHorizon` is optional and starts unset. It contains a local birthday, an integer `lifespanYears` from 1 to 88, and the local date `configuredOn`. `data/days-left.ts` owns validation, anniversary calculation, countdown totals, civil-day counts, and dot states. The first-use form and Settings reuse `ProfileBasicsSheet`; the app has no registration service yet. Saving ordinary preferences preserves this profile record. Removing it stops the countdown without affecting activity records.

Birthday entry accepts real dates from exactly 90 years before today through today. This is an app input rule, not a biological age limit. Validation records the entry date so aging past 90 or moving across timezones cannot invalidate an existing workspace. Older backups without the field remain valid. Imported records must satisfy the same rules relative to their recorded entry date.

The endpoint is local midnight on the chosen birthday anniversary; February 29 clamps to February 28 in non-leap endpoint years. The counter shows full 24-hour days and total hours/minutes/seconds remaining, calculated from the current timestamp. All units clamp to zero at/past the endpoint. Civil-day counts use calendar ordinals across DST; red dots represent dates before today, not habit completion. Dates before birth or at/after the endpoint are omitted. Today stays outlined until the next local day.

Only `LiveCountdown` updates each second. Its focus-scoped timer stops in the background or on navigation blur, then recomputes from the real timestamp on return. It never writes ticks to storage. The default life grid is one continuous chronological sequence, with one dot per date and no visible year/month headings. `components/life/life-dots.tsx` keeps a fixed-height nested scroll viewport and mounts only nearby SVG blocks inside the full scroll extent, avoiding a vertical FlatList inside the page ScrollView. It starts around today and supports a jump back to the current position. `lifeDotRange` supplies clamped counts and the today index without allocating a date object for every dot. **Open yearly** opens the existing month-by-month year view in a sheet. Both views omit the horizon date and include leap days. Neither redraws on the countdown clock tick. The `/days-left` route and navigation target remain stable for existing pins and links; the visible title is **What's left**, and both old and new names remain searchable.

BACKEND: reuse this profile record in future registration and account editing. Validate birthday and horizon on the server at entry, retain `configuredOn` across sync, and keep the chosen horizon explicitly separate from any medical or actuarial prediction. Do not introduce per-second sync or store a decrementing countdown.

## Reusable countdowns and page placement

`src/data/countdowns.ts` owns countdown date arithmetic, validation, source resolution, page placement and ordering. `src/components/life/countdowns.tsx` provides a shared editor/manager/chart above the navigator. The shell adds top and bottom placements using the stable section or tracker target; goal detail cards support `goal:<id>` placements too.

A countdown stores `source` (`custom`, `goal` or `life`), title, dates, optional current/target/unit, and `pins` with target, top/bottom position and page-local order. Goal progress/deadlines and life dates derive from their source. Life dates remain only in the profile, so removing a birthday does not leave a copy inside a card. Removing a goal converts linked cards to a standalone snapshot; removing a tracker removes its placements but keeps the countdown and log history.

Calendar arithmetic uses civil dates, including leap years and daylight-saving boundaries. Today remains outlined; previous dates fill red. Elapsed-time percentage and achievement percentage remain separate. The year chart virtualizes fixed-height rows, memoizes SVG paths, and jumps directly to the requested year. This avoids mounting tens of thousands of pressable dots.

Backups migrate an absent `countdowns` collection to `[]`. The `BACKEND` seam in the domain module describes owner-scoped countdown and placement persistence. When normalizing storage, index placements by owner/target/position/order and keep source IDs stable. Do not persist a new snapshot every second for a visual timer.

Past dot-calendar days default to review mode. Corrections require Edit this day; goal/habit editing is hidden until then. Recorded moments link to the existing timeline detail and do not fabricate history.

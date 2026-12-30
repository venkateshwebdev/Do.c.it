# Doc.it — a space for your whole life

A local-first Expo SDK 58 / React Native application for iOS, Android, and web. A consistent red, black, and white interface adapts from a phone's bottom navigation to a desktop workspace.

## Run

```sh
npm install
npx expo start
# Press w for web; scan the QR code with an SDK-compatible Expo Go client.
```

Face ID and home-screen widgets require a development build. See [local device features and setup](docs/LOCAL_FEATURES.md) for the EAS profiles, platform behavior, and device verification steps.

```sh
npm run lint
npm run typecheck
npm test
```

The first launch is **empty**, with no sample progress, profile, habits, chats, or trackers. As requested for this personal workspace, existing v1/v2 local snapshots are cleared once when upgrading to v3. New v3 progress is preserved on every subsequent launch. Data is local to each app installation or browser origin. Export regular JSON backups from Settings.

## Global search

Tap Search from any section, or press **Cmd/Ctrl+K** on web to open the full Search page. Results and filters stay in the page, with All showing pages, actions, and saved records together. Search every destination (including “time left” or “days left” for What's left), custom activities, templates, habits, goals, and saved entries. Actions open the relevant form: log a sport or expense, create an exercise/split/habit/goal, edit a tracker, or configure your life horizon. Use the underline Pages/Actions/Records tabs; while typing on web, arrow keys select, Enter opens, and Escape releases the input. Cmd/Ctrl+K focuses search again; the back arrow returns to the previous page. Search follows your pinned tabs and never creates progress just by selecting a result.

## Built-in spaces

- **Daily overview:** a compact dot calendar, today summary, quick actions, daily habits, and recent moments.
- **Dot calendar:** daily habits plus a separate checklist of daily goals. Tap today to add/edit goals or check items off. Past days open in review mode with an explicit Edit this day action and links to recorded moments. Dots fill red when every counted item is complete; partial progress fills part of the dot. Includes month/year views, completion counts, and a current streak. Plan future days without completing them early. Open it from Today or More, or pin it to a favorite tab.
- **What's left:** a live days/hours/minutes/seconds countdown from your birthday to a chosen lifespan of 1–88 years. Profile setup validates real, nonfuture birthdays within the last 90 years. Red calendar dots mark days already lived; today stays outlined. Scroll one continuous grid of every lived and remaining day, with no year/month labels. **Open yearly** shows the month-by-month view with year navigation. Edit/remove the birthday in Settings and pin What's left as a native favorite. The horizon is a personal estimate, not a mortality prediction.
- **Timeline:** dated activity, spending, income, workout, water, sleep, journal, gaming, and custom records. Search, filter, edit supported entries, and confirm deletion.
- **Money:** income and expense logging, categories, monthly budget, spending charts, and transaction history. Currency changes the display unit, not the monetary value.
- **Fitness:** 26 built-in exercises plus your own movements, muscles, equipment, and notes. Start an empty workout or create/edit reusable splits with exercise order, set counts, and rep/time/weight targets. Bodyweight exercises (including push-ups and pull-ups) track reps with optional added kg; holds track seconds. Includes session-to-split saving, rest countdown, history, external-weight volume, and progress in the correct units.
- **Habits:** custom daily intentions, editable history, current streaks, and daily progress. Historical checkoffs remain reversible.
- **Goals:** custom targets, units, deadlines, and manual progress updates.
- **Work and focus:** count-up timer with an intention, pause/resume, background/reload recovery, session history, and weekly focus chart. Only one focus/play timer can run at once.
- **Journal and wellbeing:** private reflections, mood check-ins, water, and sleep logging.
- **Games:** game shelf, playtime, results, win rate, and play timers.
- **Custom trackers:** up to 20 number/text fields, optional units, charted numeric history, and templates for reading, nutrition, swimming, badminton, and body measurements.
- **Insights:** 7/28-day statistics, time allocation, activity chart, habit consistency, and an 84-day habit heatmap.
- **Copilot:** honest **local mode**, with deterministic tracker templates, simple “Track X with Y and Z” parsing, and summaries derived from your logs. This is **not a connected LLM**. Proposed trackers require an explicit add action.
- **Settings:** profile, currency, spending/focus intentions, JSON export, validated import with a review screen, system appearance, and fresh start.
- **Reminders:** opt-in local deadline digests, session targets, and optional gym rest alerts. Upcoming items stay in an in-app page; OS alerts use generic private text. No remote push service is connected.
- **Home-screen widgets:** Today, Focus, and Next milestone, with opt-in progress, deep links, and private-section filtering.
- **Private sections:** choose Money, Journal, Gym, Focus, Games, Habits, Goals, Calendar, What's left, or an individual tracker in Settings. Use system biometrics with device passcode fallback; sections relock on background.
- **Your story:** whole-life and separate Gym, Focus, Habits, Games, Activities, Calendar, and tracker cards. Weekly/monthly recaps, past full years, a yearly day grid, and individual moments. Customize your name, headline, caption, supporting stats, and three visual themes; export Story/Post PNGs. Money, private notes, and configured private sections are excluded.

## Countdowns anywhere

Open **Customize this page** at the bottom of any main section or individual activity. Create a custom milestone, link a goal, or reuse your life horizon. Choose a start date and deadline, optionally track a numeric target, and place the same card at the top or bottom of several pages. Hide or reorder cards independently on each page. Editing a card updates every placement; deleting it asks for confirmation.

Cards distinguish elapsed time from goal achievement. **Explore timeline** opens a virtualized, scrollable chart with one dot per day and Start / Now / Deadline shortcuts. Goal cards follow the linked goal’s progress and deadline. Removing a goal preserves its countdown as a standalone snapshot. Countdown data is included in local backups; older backups start with an empty collection.

## Storage and backend integration

Native uses `expo-sqlite/kv-store`; web uses `localStorage` through a platform-specific adapter. No network services, accounts, analytics, remote push, or cloud sync are configured. Native section-lock preferences use SecureStore, and system authentication grants temporary access. Export/import works through native file pickers/share sheets and browser files. Section locks protect access inside the app; they do not encrypt the entire database or exported JSON backups.

The current repository stores a versioned snapshot and serializes writes. That is suitable for an initial personal workspace; it is not a high-volume analytics database. See [the architecture and backend guide](docs/ARCHITECTURE.md) for the repository contract, domain model, scale-up plan, and exact `BACKEND` integration comments.

## Verification

Automated domain tests cover backup round trips, invalid nested data, timer recovery and pauses, game sessions, habit reversibility/streaks, and local copilot proposals. TypeScript and Expo lint are required checks. See [the Android UI verification notes](docs/QA.md) for this pass’s device checks and remaining release coverage. Native device builds should additionally be tested for SQLite, file picking/sharing, keyboard handling, and device accessibility before release.

### Native tabs & Activities

On iOS and Android the tab bar is Expo Router's **NativeTabs**. Open **More → Customize tabs** (also in Settings) to choose three favorites, reorder them, rename labels, or pin an individual activity. The center **+ Log** and the final **More** tab are fixed and cannot be removed. Web uses the same saved choices in its compact navigation.

**Activities** brings Gym, Swimming, Badminton, Cricket, and custom sports together. Each sport has editable numeric/text metrics, optional fields, session history, and charts. Gym retains muscle/exercise/weight tracking. Choose **Add activity** to track anything else. Sports templates are created only when you choose to add them. Intentional backup imports preserve their history.

### Appearance and mobile layout

The app follows the device’s light/dark appearance automatically, including native tabs, navigation backgrounds, system status bars, forms, sheets, and charts. Red remains the accent. Mobile habits use week cards rather than a horizontally scrolling table; secondary spending insights are collapsed; empty workspaces do not show fabricated progress.

### Brand

**Doc.it — Do it. Document it.** The checked-document symbol pairs doing with recording. [Logo files and sizing guide](docs/BRAND.md).
# Do.c.it

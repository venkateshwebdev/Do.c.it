# Local reminders, private sections, widgets, and sharing

These features run from the existing local workspace. No APNs/FCM token registration, remote delivery service, account, or social posting integration has been added.

## Where to find them

- **Settings → Gentle reminders:** enable local notifications and choose deadline, session, and workout-rest reminders. The bell and **More → Reminders** open upcoming items.
- **Settings → Private sections:** choose a built-in section or individual tracker. Money can be locked independently. Enabling/removing a lock requires system authentication. Settings itself requires an unlock when a private section is locked.
- **More → Home-screen widgets:** preview and enable Today, Focus, and Next milestone. Add the widgets through the iOS/Android launcher after installing the native build.
- **More → Your story** or **Insights → Make a share card:** choose the last 7 days, last 30 days, year to date, or one saved moment. Timeline moment details also open the card maker. Signal, Midnight, and Paper themes export 1080 × 1920 Story or 1080 × 1350 Post PNGs. The system share sheet lets the user choose Instagram or another installed destination; nothing is posted automatically.

The card maker now has separate Whole Life, Gym, Focus, Habits, Activities, Games, Calendar, and individual-tracker stories. Each section also has a direct **Make a card** shortcut. Choose Year and use the arrows to browse years containing saved records; past years cover January–December, while the current year is explicitly labeled “so far.” Annual cards include a calendar grid with one mark for every elapsed day, including leap day.

Each section uses its own artwork and metrics: Gym counts completed workouts, sets, external kg × reps, and training time; Focus uses logged time and sessions; Habits uses check-ins and consistency; Games calculates win rate only from ranked results; Calendar counts fully completed planned days. Workout receipts do not double-count sessions. Activity/tracker cards count their own sessions, logged duration, and active days; unknown/custom numeric fields are not blindly summed.

Customize the name/handle, headline, caption, supporting stats, theme, and Story/Post format. Personal text is optional and edits only the current card composition. Metric values always come from records. Money, wellbeing records, notes, and configured private sections retain the existing exclusions.

[See the full-year example](audit/2026-12-25-year-cards/year-cards-preview.png): fictional 2025 data with 365 active days, 260 workouts, 780 focus hours, and 1,460 habit check-ins. The fixture generator is `node scripts/preview-year-cards.mjs`; it writes design assets only and never reads or writes the app database.

## Native build

The project uses Expo SDK 58 and Continuous Native Generation. Native identifiers are `com.venkateshu.docit`. Config plugins generate the widget extension, Android widget providers, notification settings, Face ID usage description, and SecureStore configuration. Do not hand-create `ios/` or `android/`.

```sh
npx eas-cli@latest build --profile development --platform ios
npx eas-cli@latest build --profile development --platform android
# Install the returned development build, then:
npx expo start --dev-client
```

EAS needs the existing project owner's account and the appropriate platform signing/device setup. `eas.json` also includes preview and production profiles. No cloud build or store submission was triggered during implementation.

Expo Go does not support the custom launcher widgets, and iOS Face ID needs the configured development build. Web supports the in-app reminders page, widget previews, and PNG download/share; OS scheduling and biometric locks are disabled there. Rebuild the native app after changing config plugins or native dependencies.

## Reminder rules

- Off until explicitly enabled. Permission is requested from Settings, never on first launch.
- Incomplete goals and standalone milestones get **one grouped reminder at 6 pm local time the day before**, with a rolling 30-day horizon. Completed items, life-horizon countdowns, and duplicate linked-goal countdowns are excluded. Past alert times are never replayed; a deadline entered after that day's 6 pm digest remains in the app without a late notification.
- A focus/play session with a target gets one completion notification. Pausing, stopping, or changing a session reconciles its pending alert.
- Workout rest notifications are off by default and only follow a rest timer started during the active workout.
- No promotional or streak notifications. Generic OS text contains no record titles, amounts, or notes. No sound/badge or foreground banner; the in-app page and timer provide context.
- Reconciliation changes only `docit:` identifiers and serializes scheduling. Foregrounding the app rechecks permissions and refreshes the plan. Device settings, power management, and time-zone changes while the app is closed may affect delivery; these are local notifications, not an exact-alarm service.
- The in-app page retains approaching deadlines after their alert time, through their due date. It is an upcoming-items view, not a fabricated notification history.

## Privacy behavior

Lock choices are stored separately in native SecureStore and excluded from JSON backups. Face/fingerprint matching is performed by the operating system; the app stores no biometric data. Strong Android biometrics are requested, with device-credential fallback where supported.

An unlock lasts until the app backgrounds or the user chooses **Lock private sections now**. Backgrounding clears authorizations and closes private sheets; inactive views are covered, with iOS app-switcher protection and Android screen-capture protection while locks are configured. Invalid lock storage fails closed with a retry screen.

The UI reads a filtered projection of the source state. Locked records, associated goals/countdowns, timer details, calendar habit snapshots, and conversations that could quote private records are excluded from shared screens and search. Source records remain intact. Widgets and share cards always exclude configured private sections, even during an unlocked session. Widgets additionally exclude financial/wellbeing goals; recap cards exclude financial/wellbeing entries and never include notes.

These are local app-access locks, not database encryption, server authorization, or password-protected backups. Settings export/import/reset is behind the lock gate, but a deliberately exported backup includes the user's full workspace. Lock configuration is per installation and is not synced to web or other devices.

## Widget refresh

All three widgets start with neutral opt-in placeholders and deep-link into Doc.it. Updates follow workspace changes and app foregrounding. iOS timelines replace yesterday's snapshot with “New day / Open Doc.it to refresh” at midnight. Android retains its dated snapshot until another app update. This version does not run a background fetch service. Disabling widgets replaces stored snapshots with neutral cards.

## Verification

Implementation verification is recorded in [the feature audit](audit/2026-12-25-local-features.md). Before release, install development builds and verify:

1. Enable/deny/revoke notification permission; schedule a short target, background the app, open its notification, pause/stop another target, and verify cancellation. Test grouped deadlines and optional rest alerts.
2. Enable Money and a tracker lock. Test cancel/success/passcode, direct links, pinned tabs, search, shared summaries, quick-log actions, Settings, app background/relaunch, and app-switcher previews. Verify public edits preserve private records.
3. Add all three widgets from both launchers; verify initial placeholders, opt-in updates, widget taps, locked-section filtering, disabling, and the next-day state.
4. Export all card themes/formats with real activity and long titles, inspect the PNG, cancel/complete the share sheet, and select Instagram if installed. Confirm excluded data remains excluded.

Future remote notifications can reuse reminder eligibility and preference rules behind a delivery adapter, but will need account/device registration, APNs/FCM credentials, a backend scheduler, deduplication, and revocation handling.

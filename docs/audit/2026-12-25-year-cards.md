# Section cards and full-year preview

The full-year example uses fictional 2025 records: 365 active days, 260 one-hour workouts, 780 focus hours, and four daily habits (1,460 check-ins). It is rendered with the same aggregation and SVG code as the card maker. No sample records were inserted into the app.

![Whole Life, Gym, and Focus examples](2026-12-25-year-cards/year-cards-preview.png)

The fixture generator (`scripts/preview-year-cards.mjs`) produces Story/Post SVGs for all eight example scopes, plus the derived summary JSON. Gym, Focus, Habits/Calendar, Games, and Activities/trackers have distinct background artwork within one shared layout. Names, headlines, captions, metric visibility, themes, and formats can be customized.

## Validation

- Lint and TypeScript passed.
- 71 domain tests passed. New tests verify completed-set/volume semantics, receipt deduplication, scope isolation, leap years and exact month buckets, current-year boundaries, game win-rate denominators, calendar completion, and escaped personalized text/stat selection.
- Live web editor: opened `/recap?section=gym`; verified selected Gym, the current-year label, disabled year navigation for an empty workspace, empty-state share disabling, name/headline editing, Midnight/Post selection, and switching to Focus-specific metrics. Closed the dedicated verification tab afterward.
- Independently rendered and inspected the full-year Story comparison and Gym Post artwork.

These changes reuse the existing native PNG/share service. Real-device share-sheet behavior remains a device-build check, as noted in the local-features audit.

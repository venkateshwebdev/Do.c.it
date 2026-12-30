# Hall of Guilt

A local comparison board and a deliberately funny, profane commentary layer over recorded effort. The default is **Brutal + swearing**. **Dry humour** and **Off** are available in the Hall settings. Commentary changes for an empty log, trailing a rival, tying, leading, improving, or falling behind the previous period. It makes no claim to know what happened outside the logs.

## Where it lives

- `/guilt`, More → Hall of Guilt, and the global command palette.
- A removable Today preview. Today’s compact sliders icon opens Page controls directly; the Hall visibility control is available there and in Roast preferences. Hall of Guilt uses the same sliders sheet, with Roast preferences inside it instead of a second gear in the header.
- Hall of Guilt can replace any customizable native tab. The center Log position stays fixed.
- Search also exposes **Add a rival result** as an action.

Today’s Pulse uses the standard card border, with no red top accent. Page controls always use the sliders glyph, distinct from the More tab and the gear for app Settings.

## Comparisons and provenance

The initial arenas are finished gym sessions, Work/Learning focus minutes, distinct active days, and complete calendar dots. Each custom tracker also becomes a session-count arena. The screen explains the counting rule for its selected arena.

**Last 7 days** includes today and the six preceding local calendar dates. **Previous 7** selects the adjacent earlier window. Each screen also compares your total with the seven days before its selected window. Calendar arithmetic uses local dates and handles leap days and daylight-saving boundaries.

Rivals are manually entered results: name, arena, whole-number total, and period-ending date. A result belongs to exactly seven dates, inclusive. Only matching arena/date windows appear on a board. Entries are labeled **Entered by you · unverified**; there are no seeded users, invented ranks, or fabricated community percentiles. With no rival results, the screen compares against your own prior period.

Ranks use competition ranking: equal totals share a rank, and subsequent ranks skip accordingly. Gym timeline receipts linked to a workout are not counted again. Active workouts, uncommitted timers, and future days do not count. Multiple workouts or sports on the same date contribute only one active day. Empty checklists do not earn complete dots.

## Local storage

`LifeState.guilt` contains tone, Today visibility, the selected arena, and up to 200 rival results. Older backups gain empty rival results and the default settings. Validation rejects malformed names, periods, metrics, amounts, duplicate identities, and unsupported settings. Editing the same name/arena/window updates its result instead of creating a duplicate. Changes to rivals never create or modify activity logs.

The domain logic is in `src/data/guilt.ts`; the full screen and preview live in `src/features/guilt.tsx` and `src/components/life/guilt-preview.tsx`.

## BACKEND integration

`guiltBoard` marks the replacement point for real community rankings. Connect an authenticated leaderboard source with opt-in public comparison profiles. Requests must include a canonical metric, unit, exact date window, and timezone. Responses should include stable participant IDs, display names, aggregate values, ranks, provenance, and freshness timestamps. Separate manual results from verified community results in the interface. Rank and paginate server-side; do not download every participant’s raw logs.

Tracker-specific community comparisons will need canonical activity/metric definitions: two people’s independently created tracker IDs are not interchangeable. Keep notes, journals, financial details, and other private records out of public ranking payloads. No backend or external AI call is used by the current feature; the roasts are local, fact-conditioned copy.

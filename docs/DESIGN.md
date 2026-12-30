# Docit interface and anatomy

## Layout and controls

Content uses subtle corners, flat surfaces, and red underlines for section navigation. Shared corner values live in `src/components/life/radius.ts`: cards 16, controls/fields 10, chips and icon containers 8, small badges 4, and sheets 20. Never use fully rounded capsule/pill backgrounds for app controls. Overview/Workout and anatomy-view navigation keep their flat underlines. Native Expo Router tabs and the fixed centre Log action are unchanged. Calendar dots remain circular data marks.

Page titles retain their existing type sizes. Small activity glyphs use 18–20 px artwork in 32–34 px containers; tap targets remain at least 44 px where practical. Red highlights and surfaces follow the system light/dark theme. The Activities Gym card uses the same surface, text, border, and accent tokens as the other activity cards.

The redundant “Your space” row is removed. Header actions have one consistent order: an optional primary task (add, start, save), Search, then **Page controls** at the right edge. The sliders icon always opens the same page-controls sheet directly, including Today. All use icon-only 44 px tap targets with 20 px artwork; no labelled Customize button or additional toolbar occupies page content. Pages without configurable content omit the sliders.

Page controls combine countdown placement/ordering and page-specific configuration: Roast preferences in Hall of Guilt, Edit life horizon in What's left, and Edit tracker for custom activities. More's tab customization also lives here instead of a full button above its content. The gear is reserved for app Settings, reachable through More, Search, and the desktop sidebar; global Quick log remains in the fixed centre tab. Do not register settings as a primary header action. Saving a countdown returns to the same page-controls sheet, including its page-specific action. On iOS, opening a separate editor waits for the controls sheet's dismissal.

## Real 3D anatomy

The former hand-drawn SVG is replaced by an open-licensed anatomical mesh. [Écorché](https://github.com/Charleeh/ecorche) combines BodyParts3D and Z-Anatomy. Asset credits, licence terms, the pinned source revision, and reproduction instructions are in [assets/anatomy/ATTRIBUTION.md](../assets/anatomy/ATTRIBUTION.md). Derivative meshes remain CC BY-SA 4.0. In-app credits are available from Gym's **3D / 32** button.

- `assets/anatomy/model.json`: quantized buffers, 531,958 triangles and 36 draw batches.
- `assets/anatomy/manifest.json`: all 634 source structures, training mappings, and source SHA-256.
- `scripts/build-anatomy.mjs`: reproducible meshoptimizer reduction and packing.
- `src/lib/anatomy-renderer.ts`: lighting, GPU picking, resource cleanup, and camera animation.
- `src/lib/anatomy-camera.ts`: front/side/back orientation and framing by target.
- `src/components/life/muscle-map.tsx`: Expo GL surface, reduced-motion support, and fallback.
- `src/components/life/muscle-explorer.tsx`: camera controls, selection, exercise links, and attribution.

The model is bundled locally and needs no network request. Expo GL is SDK-compatible and included in Expo Go. It renders on state changes and during the 650 ms camera transition, with no idle animation loop. The shader preserves surface normals, tendon differences, and source ambient occlusion in a monochrome material; the selected target is red. Picking renders IDs into an offscreen framebuffer and does not flash selection colours on screen. The canvas background, selection accent, and neutral materials follow the current theme. Theme changes redraw the existing renderer without reloading the mesh or resetting the selected muscle or camera.

Selecting a lateral deltoid turns the body sideways; posterior deltoids turn toward the rear; lats turn to the back. Front, Side, and Back reset to a full-body view. There is no drag-to-rotate gesture. A labelled cutaway hides the lats, trapezius, and thoracolumbar fascia when selecting the deeper erector spinae. Left and right structures map to the same training target. The searchable text selector supports small regions, keyboard/screen-reader use, and devices without 3D rendering. Reduced-motion settings make transitions immediate.

## Logging sheets

Quick log has a dedicated type picker with compact icons, a clear selected state, and a return action that preserves the draft. Forms use a consistent hierarchy: entry type, title, numeric metric, classification, and optional date/notes. Duration and water presets are shortcuts; new fields remain empty until the user enters or selects a value.

`log-fields.tsx` shares the numeric metric, disclosure row, and accessible validation feedback between quick logging and custom activity sessions. `Sheet.footer` keeps the Save action outside the scrolling body and respects the device's bottom safe area. Numeric tracker fields and type tiles collapse to one column on narrow screens or with larger text. Existing storage fields and validation are preserved.

## Money

Money uses a themed monthly cash-flow card, with a large net total and compact Income/Expenses controls. Net is explicitly income minus expenses, not an account balance. Month arrows browse history; adding a quick transaction returns to the current month and clears the activity filter because quick logs default to today. The shared Search/Page controls header and native tabs stay unchanged.

A compact monthly-limit card opens an inline budget editor with a persistent Save footer. The limit is the existing profile setting, applies to every month, and can be disabled with zero. A segmented progress track and explicit remaining/overspent text accompany it. Page controls also expose Monthly budget.

Transactions are grouped by local date with small category icons and signed, cent-accurate display amounts. Long amounts and narrow layouts place the amount under the title instead of truncating it. Filters and the spending breakdown open sheets, keeping the main page concise. The breakdown shows actual daily expenses and category totals for the selected month. Pagination expands in place, and transaction details still use the existing Timeline editor. There are no sample records or invented charts in a new workspace.

`src/data/money.ts` aggregates local logs using device-local calendar-month boundaries and minor currency units. It includes the backend replacement boundary. All surfaces and text follow the device theme.

## Exercise compatibility

Muscle labels lead with familiar gym names, followed by the canonical anatomy in parentheses, such as **Lats (Latissimus dorsi)** and **Side delts (Lateral deltoid)**. Pickers and the atlas emphasize the gym name; forms, filters, and exercise descriptions use the same naming. Search recognizes both names. Where the gym and anatomical name are identical, the label appears once.

There are 32 stable training targets and 71 built-in exercises. These are training selections, not a claim to expose every clinical structure. Exercise associations describe muscles involved, without implying complete isolation.

Custom exercises retain optional `primaryMuscleId` and `secondaryMuscleIds`, equipment, tracking mode, and free-text areas. Creating from the atlas preselects that muscle; exercises remain usable in custom splits and sessions. Existing IDs, stored workouts, and backup compatibility are preserved.

BACKEND: persist stable muscle IDs with custom exercises. Keep historical set snapshots and tracking units immutable when definitions change. These fields remain optional for older local data; no reset or history rewrite is required.

## Hall of Guilt

The Hall uses the same themed cards, compact icons, rectangular controls, and type hierarchy. Roasts use actual logged comparisons, with a removable Today preview. Rival totals are clearly marked manual and unverified until a community service is connected. See [HALL_OF_GUILT.md](HALL_OF_GUILT.md) for counting rules, storage, and the backend boundary.

## What's left

The section is named **What's left** throughout navigation, setup, page controls, and new life-countdown defaults. Existing user-authored countdown titles and custom tab labels stay intact.

**Your life in days** defaults to a continuous, scrollable field of dots, from birth through the day before the chosen horizon. There are no year/month headings or yearly pagination in this default view. Lived days are solid red, today is outlined red, and future days are hollow. It initially centers the present boundary, with a compact target icon to return there after scrolling. **Open yearly** presents the prior year selector and month rows in a separate sheet; closing it preserves the continuous grid's position.

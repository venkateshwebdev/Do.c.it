# Doc.it

**Do it. Document it.**

The name brings doing and documenting together. A checked document represents an action completed and recorded. The custom lowercase wordmark keeps `doc` in the current foreground color and `.it` in red.

- [Logo preview](../assets/brand/docit-logo-preview.png)
- [Transparent PNG: light](../assets/brand/docit-logo-light.png) · [dark](../assets/brand/docit-logo-dark.png)
- [Light-theme vector logo](../assets/brand/docit-logo-light.svg)
- [Dark-theme vector logo](../assets/brand/docit-logo-dark.svg)
- [App icon](../assets/images/docit-icon.png)

The wordmark uses outlined geometry rather than an installed font. `assets/brand/geometry.json` is shared by the in-app `Brand` component and the asset generator. Both SVG logos have transparent backgrounds. Run `node scripts/generate-icons.mjs` to regenerate the SVG masters, launcher icon, adaptive foreground, splash mark, and favicon. Native launcher/splash changes appear in a newly built app; Expo Go controls its own launcher icon.

Mobile and compact web screens use the current section title and subtitle in the top app bar, using the same 22/11 font sizes as Today and its date. The logo stays in the desktop sidebar and brand assets. Page headings and descriptions are not repeated in the content; page actions remain below. Today’s date and Settings shortcut also sit in the app bar, leaving more room for progress.

UI icons default to 20 dp; tab and sport icons are 24 dp. Icon buttons retain 44 dp touch targets. App icons and native tab templates share editable SVG geometry, with distinct sport artwork. Today uses the original filled home asset in `assets/images/tabIcons`. Set sizes and stroke in `assets/icons/config.json`; see [icon editing and regeneration](ICONS.md). Android keeps a smaller 48 × 36 dp selection indicator. Its appearance uses SDK 58's native screen override, with all theme and label colors specified together. Recheck this override when upgrading Expo/React Native Screens.

PNG wordmark copies are 900 × 288 raster exports of the SVG masters. The editable SVGs are the source of truth.

Verified the header, activity rows, and smaller native tab icons on Android in light and dark mode. Lint, typecheck, and all-platform bundle export passed.

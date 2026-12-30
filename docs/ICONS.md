# Editable outline icons

Home uses the original [home.png](../assets/images/tabIcons/home.png) asset and its 2×/3× variants throughout the app, native tabs, and tab preview. Other icons share the vector geometry in [paths.json](../assets/icons/paths.json), with a 24 × 24 viewBox, round caps, and round joins. Dedicated assets depict a badminton shuttlecock, cricket bat and ball, swimmer, runner, bicycle, tennis racket, and football.

## Change sizes

Edit [config.json](../assets/icons/config.json):

```json
{
  "defaultSize": 20,
  "strokeWidth": 1.8,
  "tabSize": 24
}
```

`defaultSize` is the default size of app icons in dp. `tabSize` controls native tabs, compact web tabs, and the tab customization preview. Tab glyphs are 24 dp; sport rows also use 24 dp artwork. The 10 dp setting was removed. `strokeWidth` is measured in the shared viewBox, so lines scale with the icon.

After changing tab size or shared artwork/stroke, run:

```sh
npm run icons
```

This updates standalone SVGs in `assets/icons/svg`, native template images at 1×/2×/3× density in `assets/icons/native`, and the static asset map. Restart/reload the app if the device caches the old tab images. Generated assets are included with the project, so running the app and building it do not require a browser.

The generator uses a separate temporary Chrome profile. Set `DOCIT_CHROME_PATH` if Chrome is installed somewhere other than the default path.

## Per-icon control

```tsx
<Icon name="badminton" size={24} stroke={1.8} color={C.red} />
```

`Icon` renders SVG shapes through `react-native-svg`; size and stroke are independent props. Home renders the provided image asset with theme tinting, so stroke does not apply to Home. Edit the shared path definitions for an artwork change, then regenerate the standalone SVGs and tab images.

Expo Router NativeTabs remain platform-native. Android native tab image sources cannot render SVG directly, so both platforms use density-specific template exports of the exact same geometry. Native tinting supplies light/dark and selected colors. Icon buttons keep their 44 dp tap targets independently of glyph size.

The fixed center Log asset is a red circle with a white plus. NativeTabs renders it in original colors; other icons use template tinting. Log always opens the logging sheet and never replaces the current selected tab.

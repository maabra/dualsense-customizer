# DualSense Studio

An interactive 3D playground for mixing DualSense controller parts, colors, and finishes. Built with Vue 3, Three.js, and Vite, the app runs entirely in the browser and can be hosted as a static website.

## Features

**Design**

- Paint 8 part groups or 25 individual pieces. Click a part on the 3D controller, or pick it from the menu.
- 15 retail colors, 28 limited editions with rendered previews, and any custom color by picker or hex code.
- Finishes for each part, plus a separate finish for printed edition artwork.
- Import your own texture for a part (session only).
- Copy a left piece to its right counterpart, and the other way round.
- Randomize with matching colors, retail colors or a mix of two editions. Lock parts to keep them.
- Undo and redo for every change.

**Preview**

- Drag to rotate, right-drag to move, scroll to zoom. Touch uses one finger to rotate and two to move and zoom.
- Front, rear and perspective views, automatic rotation and five backgrounds.
- Studio reflections, area lights, clear refractive face buttons and an illuminated light bar with [player colors](https://blog.de.playstation.com/?p=157987).
- Two models: Original (36.6 MB) and Low Definition (7.2 MB). The studio suggests one for your device and can remember your choice.

**Keep and share**

- The current design saves automatically, and up to 60 named designs can be kept in the browser.
- Short share links. Opening one never overwrites your own design: "Back to mine" returns to it.
- Export and import designs as JSON, and save PNG images up to 4K, optionally with a transparent background.
- Show the light bar color on a real DualSense over USB or Bluetooth in Chrome or Edge on a computer. This is experimental: the messages follow the Linux driver's format, but have only been tested against a simulated controller.

Press `?` in the studio for keyboard shortcuts.

## Asset status

The default controller uses the supplied model and its original textures. All 28 listed edition entries include reference-based artwork approximations. Wolverine and fifteen other front layouts use photo-derived contours; complex character illustrations and some logos remain simplified. These are not extracted official texture maps. See the asset documentation for per-edition accuracy limits. The catalog does not claim to cover every regional or promotional release.

Part-selector pictures are rendered from the controller model by `npm run part-icons`. See the [icon notes](public/icons/README.md). Neither they nor the controller artwork are image-generated.

Recreated artwork and independent ink finishes are baked into the supplied model's native UV charts. Shell halves share a continuous layout, while touchpad artwork has its own perspective registration. Clear face-button caps sit above separate symbol inserts. Imported textures use the supplied model's original UV layout. Choosing an edition changes only the selected part; **Use on the whole controller** applies a complete edition.

Imported textures must match the model's UV layout. Imports remain in the current browser session, including when switching model quality, but are not included in saved designs, share links or undo. See [the asset guide](public/ASSETS.md) for material sets and reference maps.

This is a visual configurator. Connected surfaces are separated by geometry and spatial bounds; continuous rear-shell and center-trim surfaces are divided at the center plane. The result does not imply physical seams, replacement-part availability, or mechanical compatibility.

## Local development

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run build` | Regenerates the SVG masters and builds the site into `docs/` |
| `npm run preview` | Serves the production build |
| `npm test` | Unit tests: saved designs, links, undo, randomizing, artwork, controller messages |
| `npm run test:e2e` | Browser tests. Run `npx playwright install chromium` once, or set `CHROMIUM_PATH` |
| `npm run thumbnails` | Re-renders the edition previews after artwork or lighting changes |
| `npm run part-icons` | Re-renders the part pictures in the menu after model, lighting or part list changes |

## Deployment

Production output is written to `docs/` and included in the repository. With branch-based GitHub Pages, the repository-root entry redirects to `docs/`, so visitors receive the compiled app rather than Vue source. Directly serving `docs/` also works. Vite removes the redirect from development and production app HTML to avoid redirect loops.

The included GitHub Actions workflow builds `docs/` and publishes it with the root redirect and 404 page, matching the branch-hosted layout. This keeps model paths consistent whichever deployment runs last. It runs on pushes to `main` or through a manual workflow run. Repositories using this workflow must select **GitHub Actions** as their Pages deployment source.

The HTML includes its own dark startup and failure screen, independent of the JavaScript bundle. A standalone dark 404 page is included as well.

Vite's relative asset base supports repository Pages paths and custom domains. No backend, API keys, or database are required.

## Project structure

| Path | Purpose |
| --- | --- |
| `src/App.vue` | Layout, menus, camera, sharing and keyboard shortcuts |
| `src/components/` | Panels, dialogs, icons and the mobile drawer |
| `src/store.js` | The current design, part selection, undo, autosave and messages |
| `src/design.js` | Validation of designs, share links and version migration |
| `src/library.js`, `src/history.js`, `src/randomize.js` | Saved designs, undo history and random designs |
| `src/catalog.js` | Part groups, individual pieces and palettes |
| `src/studio.js` | Three.js scene, camera, model loading, part picking, image capture and cleanup |
| `src/part-material.js` | Shaders, and how a selection maps to a physical material |
| `src/edition-artwork.js`, `src/catalog-artwork.js`, `src/gta-artwork.js` | Drawing code for edition artwork |
| `src/traces/` | Reference contours, one file per edition, downloaded when needed |
| `src/controller-link.js` | Light bar messages for a real controller |
| `public/models/` | Prepared models with configurable part materials |
| `public/thumbnails/` | Rendered edition previews |
| `assets/original/` | Source Collada model and matching 4K textures |
| `tests/` | Unit and browser tests |

Prepared models are included, so builds don't require Python. The scripts that convert the source models (`prepare_models.py`, `prepare_original.py`) are not part of this repository. After producing a new Original model, run `scripts/compress-model.mjs`, which stores its textures as lossless WebP and verifies that no pixel changed.

The share-link format depends on the order of `advancedParts` in `src/catalog.js`. Append new parts to the end.

Older shared builds using grouped selections are migrated to the individual-part format when opened.

## Catalog review

The [catalog audit](public/CATALOG-AUDIT.md) records visual corrections across the 28 listed editions. GTA variants include separate palm/VI relief and iridescent coatings; edition-specific material regions remain configurable.

## Vector artwork and shared mapping

All 28 listed editions include [SVG artwork masters](public/artwork-vectors/manifest.json). Artwork and finish maps are baked into reusable charts from the supplied model's original UV layout. Desktop Original artwork uses 4K maps; mobile sizes adapt to limit memory. Each edition retains its distinct material regions and independent artwork finish. SVG artwork remains a reference-based approximation.

## Whole-controller appearance

Choose **Whole controller** in Customize to apply a color, limited-edition appearance, or finish across every part, then adjust individual pieces. All 28 listed editions include artwork approximations, with fidelity varying by reference quality. Mapped editions also offer an independent **Artwork finish**, including metallic print against a matte shell. See [asset documentation](public/ASSETS.md) for the reference methods and known differences.

## Credits

This is an unofficial testing prototype. The project claims no ownership of third-party controller designs, artwork, logos, trademarks, or promotional photographs. See [asset rights and the testing-purpose notice](public/RIGHTS.md). The supplied model's CC BY 4.0 attribution is preserved.

“Playstation 5 Dualsense” by [AHarmlessPotato](https://sketchfab.com/AHarmlessPotato), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Original model](https://sketchfab.com/3d-models/playstation-5-dualsense-878c1f882808477ab81c2fe86d5a3936). Modifications include grouping and splitting surfaces for independent customization and normalizing root transforms.

An unofficial fan project, unaffiliated with Sony Interactive Entertainment. Controller designs, edition artwork, and trademarks belong to their respective owners. The interface uses [DM Sans](https://github.com/googlefonts/dm-fonts) under the SIL Open Font License, bundled with the app so no fonts load from third parties.

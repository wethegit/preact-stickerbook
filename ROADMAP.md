# Roadmap

Work towards **v6**.

## Done

- [x] Toolchain: Vite 8, ESLint 10 flat config, TypeScript 6, Node 24
- [x] Fix stickers sometimes never rendering on first load (resize race)
- [x] Fix drags dropping on fast pointer moves (pointer capture)

## Tooling

- [x] Releases with Changesets and npm trusted publishing (replaces the publish-on-every-push workflow)
- [x] CI: current actions, format check, CodeQL v4
- [x] Dependabot: grouped updates, allow major versions, GitHub Actions updates
- [x] Vitest + Testing Library, with tests for the sticker helpers, `useStickerbook` and `Stickerbook`
- [x] Evaluate Preact 11 and widen the peer range (develops on 11; CI also tests Preact 10.15.1 and the latest 10)

## Fixes

Known bugs with an `it.fails` test are marked _(test)_; when fixing one, switch its test to `it`.

- [x] Replace `wtc-simplegl` with direct WebGL2 in `renderSticker`. The use case is one shader pair, a quad and a texture per sticker, so it doesn't need a dependency. While there:
  - delete each sticker texture after drawing (they currently leak on every export)
  - drop the unused `u_time` uniform
  - remove the `wtc-simplegl` module declaration in `src/types.d.ts`, which also clears the `TS7016` warning in the build
- [x] `exportStickerbook`: stickers that were never moved, scaled or rotated have no `position`/`scale`/`rotation`, so export throws; fall back to defaults
- [x] `exportStickerbook`: `toBlob` failure never rejects (the promise hangs); size validation uses `&&` instead of `||`
- [x] Export at GPU limits: stickers missing from very large outputs (shrunk WebGL drawing buffer), and sticker images over `MAX_TEXTURE_SIZE` drawing nothing
- [x] Backgrounds with no `type` tile in the preview but cover in the export; default to `scene` in both
- [x] Deleting a sticker within 100ms of moving it crashes (position callback has no cleanup); helpers should no-op on unknown ids instead of throwing inside state updaters
- [x] `deleteSticker` / `reorderSticker` / `patchSticker` mutate the sticker objects they're given
- [x] `position`, `rotation`, `scale` leak onto the sticker's DOM node as attributes
- [x] Sticker images that fail to load (e.g. no CORS) stay stuck in the loading state with no error
- [x] `addSticker` ids can collide (`Date.now()`); use `crypto.randomUUID()`
- [x] `useRef(document.createElement("canvas"))` creates a canvas on every render; add `willReadFrequently` to the hit-test context (replaced the canvas with a ≤256 px alpha map read once at load)
- [x] Click-through on transparent areas: z-indexes are compared as strings (`"10"` sorts before `"9"`, so the wrong sticker is picked with 10+ stickers), and the pointerdown goes to every sticker underneath, so each one is focused and reordered
- [x] Packaging: `preact` peer-only (done), export missing public types (`UseStickerbookReturn`, `OverlayType`, and every other type used by the public API; CI now checks this)
- [x] Rename the misspelled `Sticker__controll-*` classes to `Sticker__control-*` and drop the unused `.Sticker__canvas` rule. Not breaking: built class names are hashed by CSS modules, so the `data-sticker-*` attributes are the stable hooks

## Breaking changes to batch into v6

- [x] `Vec2` → plain `{ x, y }` in the public API: positions come out as `{ x, y }` and go in as any wtc-math `Vec2Like`
- [x] Consistent scale units: `defaultScale` now uses the same board-relative unit as `initialScale`/`onScale` (default `0.1`, `DEFAULT_STICKER_SCALE`); stickers also stop reporting placeholder values before their image loads
- [x] Raise the `preact` peer floor to `^10.15.1`: the type declarations need it (`Dispatch` from `preact/hooks`), so 10.13.0–10.15.0 only work untyped
- [x] Decide on the license (`package.json` says ISC, `LICENSE` is GPL-3.0): ISC, `LICENSE` updated to match

## Documentation and demo

- [x] VitePress site in `docs/` with live Preact demos and a TypeDoc API reference, deployed to GitHub Pages
- [x] Document importing `style.css`, the coordinate/scale units, and the keyboard shortcuts
- [x] Rebuild the demo app (replacing the CodePen): a showcase on the docs' Demo page, also served by `npm run dev`, with original sticker art
- [x] Exports tile `pattern` backgrounds at the image's own pixel size, while the preview scales them to the board, so exporting at a size other than the `Stickerbook`'s `outputWidth` changes the pattern's scale: new `boardWidth` export option

## Later

- [ ] Accessibility pass: sticker names/roles, live-region announcements, decorative backgrounds, delete button, case-insensitive shortcuts
- [ ] Undo/redo history in `useStickerbook`
- [ ] Two-finger pinch to scale/rotate, wheel to scale
- [x] Serialise/deserialise to JSON: stickers are plain data now, so `JSON.stringify` and `JSON.parse` are enough (see "Saving and loading" in the docs)
- [x] Lock: `controls` on stickers (#9)
- [ ] Duplicate, flip, keep-in-bounds
- [ ] Sticker opacity: `opacity` (0–1) on `StickerItem`, saved and patchable like `scale`, with an `onOpacity` callback and an `opacity` entry in `controls`. The export renderer needs to apply it too (multiply alpha in the WebGL shader), and click-through hit-testing should count a faded sticker as more transparent
- [ ] Remove the deprecated `disableRotation` (v7)
- [x] Export options: `mimeType`, `quality` and `backgroundColor` (#112). `pixelRatio` is covered by `outputWidth` with `boardWidth`
- [ ] Configurable keymap and labels; stable class names / CSS custom properties for theming
- [ ] React support: today React apps can only mount the board as a Preact island. Either publish a React build of the same source (e.g. `@wethegit/preact-stickerbook/react`, swapping `preact`/`preact/hooks` for `react`), or split a framework-free core (geometry, hit-testing, helpers, export) from thin Preact and React wrappers. Preact specifics to handle: `preact` and `preact/hooks` imports (4 files each), the lowercase `tabindex` attribute and Preact's JSX types. Needs testing under React, especially pointer capture and focus handling. Likely a major release

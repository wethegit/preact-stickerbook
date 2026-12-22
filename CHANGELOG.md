# @wethegit/preact-stickerbook

## 6.0.0

### Major Changes

- [#180](https://github.com/wethegit/preact-stickerbook/pull/180) [`b0934b2`](https://github.com/wethegit/preact-stickerbook/commit/b0934b2c29f6526e8884765a6c4893cf6a715fa7) Thanks [@liamegan](https://github.com/liamegan)! - Positions are plain `{ x, y }` objects on the way out and any wtc-math `Vec2Like` on the way in.

  `Vec2` keeps its components in private fields, so `JSON.stringify` and `structuredClone` turned a saved position into `{}`: stickers saved to localStorage or a server lost their positions without an error.

  - `onPosition` (and so `onPositionSticker` and `StickerItem.position` from `useStickerbook`) now gives a plain `{ x, y }` in unit values instead of a `Vec2`. If you called `Vec2` methods on it, convert first: `new Vec2().resetToVector(position)`.
  - `initialPosition`, `StickerItem.position` and `patchSticker` accept a `Vec2`, an `{ x, y }` object or an `[x, y]` array (`Vec2Like`, now re-exported from this package).
  - wtc-math is still used internally; you no longer need to install it to work with positions.

- [#181](https://github.com/wethegit/preact-stickerbook/pull/181) [`a67e96f`](https://github.com/wethegit/preact-stickerbook/commit/a67e96fbc7c79e583171d5d39601b0668fa31949) Thanks [@liamegan](https://github.com/liamegan)! - The `preact` peer range is now `^10.15.1 || ^11.0.0`. The type declarations use `Dispatch` from `preact/hooks`, which Preact 10.15.1 added, so 10.13.0–10.15.0 only worked without type-checking.

- [#180](https://github.com/wethegit/preact-stickerbook/pull/180) [`2cdeba4`](https://github.com/wethegit/preact-stickerbook/commit/2cdeba49b3328b5bddb12dcec2c8b66e794bdc46) Thanks [@liamegan](https://github.com/liamegan)! - `defaultScale` now uses the same unit as `initialScale`, `onScale` and `StickerItem.scale`: half the sticker's shorter side as a fraction of the stickerbook's width. The default is `0.1` (the shorter side spans 20% of the width), exported as `DEFAULT_STICKER_SCALE`.

  Before, `defaultScale` was a multiplier of the image's own pixels, so a sticker's default size depended on the image's resolution and the screen width, and exports of never-scaled stickers didn't match what was on screen. Saved `scale` values keep their meaning; if you passed `defaultScale`, convert it to the new unit.

### Minor Changes

- [#185](https://github.com/wethegit/preact-stickerbook/pull/185) [`f5c97e7`](https://github.com/wethegit/preact-stickerbook/commit/f5c97e73e2c40309b30ef09c30ed8c438e0940a8) Thanks [@liamegan](https://github.com/liamegan)! - `exportStickerbook` takes an optional `boardWidth`: the `outputWidth` of the `Stickerbook` being exported. Pattern backgrounds tile at their image's size in board pixels, so exports at a different size from the board used to tile them at the wrong scale (three times too small in a 3× export, for example). With `boardWidth`, they keep their size relative to the board. It defaults to `outputWidth`, which is the old behaviour.

- [#191](https://github.com/wethegit/preact-stickerbook/pull/191) [`2b7385d`](https://github.com/wethegit/preact-stickerbook/commit/2b7385d0652b9b9dc2a4ce6764ecf555ab1a2451) Thanks [@liamegan](https://github.com/liamegan)! - `exportStickerbook` can encode JPEG and WebP as well as PNG ([#112](https://github.com/wethegit/preact-stickerbook/issues/112)):

  - `mimeType`: `"image/png"` (default), `"image/jpeg"` or `"image/webp"`, for `image` and `blob` exports. Exported as `EXPORT_MIME_TYPES`, with an `ExportMimeType` type.
  - `quality`: `0` to `1`, for JPEG and WebP.
  - `backgroundColor`: a CSS colour painted behind everything. JPEG exports default to white, since JPEG has no transparency (transparent areas would otherwise come out black).

  Browsers fall back to PNG for types they can't encode (Safari can't encode WebP), so the export now rejects in that case instead of returning a PNG.

- [#178](https://github.com/wethegit/preact-stickerbook/pull/178) [`1bc214d`](https://github.com/wethegit/preact-stickerbook/commit/1bc214d70de0f400f35320c776e20cad5f3641ed) Thanks [@liamegan](https://github.com/liamegan)! - Export every type the public API uses, so they can be imported:

  - `UseStickerbookReturn`, `Overlay`, `OverlayType` and `StickerbookDimensions`
  - the helper option types `AddStickerOptions`, `DeleteStickerOptions`, `PatchStickerOptions`, `ReorderStickerOptions` and `ExportStickerbookOptions`, and `ExportReturn`
  - the `ORDER_DIRECTIONS`, `OVERLAY_TYPES` and `EXPORT_FORMATS` constants the `OrderDirection`, `OverlayType` and `ExportFormat` types come from

- [#179](https://github.com/wethegit/preact-stickerbook/pull/179) [`a8a0295`](https://github.com/wethegit/preact-stickerbook/commit/a8a0295ea61ed441cecf5b32b03035e3e17c247c) Thanks [@liamegan](https://github.com/liamegan)! - Support Preact 11: the peer range is now `^10.13.1 || ^11.0.0`.

  - Fix the published type for `Sticker`, which returned the `JSX` namespace rather than `JSX.Element`. Apps type-checking their dependencies (`skipLibCheck: false`) got "Cannot use namespace 'JSX' as a type".
  - The library's type declarations need Preact 10.15.1 or newer (that's when `preact/hooks` started exporting `Dispatch`); at runtime it works from 10.13.1.

- [#192](https://github.com/wethegit/preact-stickerbook/pull/192) [`e2b52a8`](https://github.com/wethegit/preact-stickerbook/commit/e2b52a887fb23a9d1157e801681e59132516a71b) Thanks [@liamegan](https://github.com/liamegan)! - New `controls` on stickers turns off moving, rotating or scaling ([#9](https://github.com/wethegit/preact-stickerbook/issues/9)):

  ```tsx
  <Sticker {...sticker} controls={{ position: false, rotate: false }} />
  ```

  - `position: false` stops dragging, the arrow keys and the align/centre keys. The arrow keys then scroll the page as usual.
  - `rotate: false` and `scale: false` apply to the corner handle and their keys. With both off, the handle is hidden.
  - A locked sticker can still be focused, reordered and deleted.
  - `controls` is part of `StickerItem`, so it's saved with the sticker. New `StickerControls` type.

  `disableRotation` still works, as `controls: { rotate: false }`, but is deprecated.

- [#175](https://github.com/wethegit/preact-stickerbook/pull/175) [`315931b`](https://github.com/wethegit/preact-stickerbook/commit/315931b6a943778adaeaeb839b559d0f6617b557) Thanks [@liamegan](https://github.com/liamegan)! - Report sticker images that fail to load:

  - New `onError(error, id)` prop on `Sticker`, called when its `image` can't be loaded (e.g. a broken URL, or an image served without CORS headers). The sticker renders nothing. Without `onError` the error is logged to the console; before, the sticker stayed in its loading state with no sign of what went wrong.
  - New `OnErrorHandler` type.
  - If a sticker's `image` changes while the previous one is still loading, the previous image is ignored when it finishes.
  - `loadUrlAsImage`, and so `exportStickerbook`, now rejects with an `Error` naming the URL instead of a bare `Event`.

### Patch Changes

- [#173](https://github.com/wethegit/preact-stickerbook/pull/173) [`d07e309`](https://github.com/wethegit/preact-stickerbook/commit/d07e3093d20c13f7185fd627e4d784139251537a) Thanks [@liamegan](https://github.com/liamegan)! - Backgrounds without a `type` now cover the stickerbook in the preview, matching the export. Before, the preview tiled them like a `pattern` while the export drew them as a `scene`.

- [#184](https://github.com/wethegit/preact-stickerbook/pull/184) [`91e765d`](https://github.com/wethegit/preact-stickerbook/commit/91e765d325476da7e8874f3e76bf46fc88e4a5df) Thanks [@liamegan](https://github.com/liamegan)! - Backgrounds whose image URL contains quotes, spaces or parentheses now show in the preview. The URL was put in an unquoted CSS `url()`, which the browser rejected, so backgrounds such as inlined SVG data URLs were silently missing (they were still drawn in exports).

- [#168](https://github.com/wethegit/preact-stickerbook/pull/168) [`77d7390`](https://github.com/wethegit/preact-stickerbook/commit/77d739056ffc2eec4cb8efb051bb96a439cc4d51) Thanks [@liamegan](https://github.com/liamegan)! - Fix stickers sometimes never rendering on first load, and drags dropping when the pointer moves quickly.

  - `Stickerbook` measures itself on mount and follows its container with a `ResizeObserver` instead of debounced window `resize`/`scroll` listeners. This also picks up container-only resizes.
  - `Sticker` captures the pointer while moving and rotating/scaling, and always commits the rotation when the interaction ends.
  - Stickers rescale correctly across consecutive resizes of the same ratio.
  - `StickerbookContextProps` no longer has a `position` field.

- [#170](https://github.com/wethegit/preact-stickerbook/pull/170) [`20ef58d`](https://github.com/wethegit/preact-stickerbook/commit/20ef58dfbb198a9aab48861b6eb005d9003355f2) Thanks [@liamegan](https://github.com/liamegan)! - Sticker helpers are safer to use in state updaters:

  - `deleteSticker`, `reorderSticker` and `patchSticker` no longer mutate the sticker objects they're given. Changed stickers are copied; unchanged stickers keep their identity.
  - They return the original array, instead of throwing, when no sticker matches the `id`. Invalid `direction` and `prop` values still throw.
  - `addSticker` gives new stickers unique ids via `crypto.randomUUID()` (with a fallback for non-secure contexts). Previously two stickers added in the same millisecond got the same id.
  - Fixed a crash when deleting a sticker within 100ms of moving it.

- [#182](https://github.com/wethegit/preact-stickerbook/pull/182) [`93bc9d6`](https://github.com/wethegit/preact-stickerbook/commit/93bc9d623aae86aae035fa084803c5ecfd69c663) Thanks [@liamegan](https://github.com/liamegan)! - The `LICENSE` file is now ISC, matching the `license` field in `package.json` (and so what npm has always shown). It previously contained the GPL-3.0 text.

- [#172](https://github.com/wethegit/preact-stickerbook/pull/172) [`37d307f`](https://github.com/wethegit/preact-stickerbook/commit/37d307fd0a7b7a3602efcac5d85f9b2c3e3d4f7d) Thanks [@liamegan](https://github.com/liamegan)! - Fix sticker export at GPU limits:

  - Very large exports (past about 33 megapixels in Chrome, e.g. 8000×8000) no longer come out without stickers. The browser shrinks a WebGL canvas that big, so stickers are now drawn at the size it allows and scaled up to the output.
  - Sticker images bigger than the GPU's texture limit (16384 px on most desktops, as low as 4096 on some phones) are scaled down to fit instead of being left out of the export.

- [#168](https://github.com/wethegit/preact-stickerbook/pull/168) [`77d7390`](https://github.com/wethegit/preact-stickerbook/commit/77d739056ffc2eec4cb8efb051bb96a439cc4d51) Thanks [@liamegan](https://github.com/liamegan)! - Packaging updates:

  - `preact` is now only a peer dependency, avoiding duplicate copies of Preact in consuming apps.
  - The `exports` map includes a `types` condition, so TypeScript resolves the bundled declarations under `moduleResolution: "bundler"`/`"node16"`.
  - All `preact/*` subpath imports (including `preact/jsx-runtime`) are kept external.

- [#180](https://github.com/wethegit/preact-stickerbook/pull/180) [`2cdeba4`](https://github.com/wethegit/preact-stickerbook/commit/2cdeba49b3328b5bddb12dcec2c8b66e794bdc46) Thanks [@liamegan](https://github.com/liamegan)! - A sticker no longer calls `onPosition`, `onScale` or `onRotate` before its image has loaded. With a slow image it used to report position 0,0, rotation 0 and a meaningless scale, overwriting the saved values, so the sticker could jump to the corner when it loaded.

- [#176](https://github.com/wethegit/preact-stickerbook/pull/176) [`724d95d`](https://github.com/wethegit/preact-stickerbook/commit/724d95dc204e3f3fbd6bbe6e7a89dd8df8415e8d) Thanks [@liamegan](https://github.com/liamegan)! - Lighter hit-testing for clicks on a sticker's transparent areas. Each sticker now reads its image's alpha channel once, at no more than 256 px on its longest side, and keeps that instead of a full-size canvas copy of the image (64 KB at most, where a 2000×2000 sticker used to hold 16 MB). It also no longer creates a throwaway canvas on every render. Images whose pixels can't be read are treated as opaque instead of throwing.

- [#177](https://github.com/wethegit/preact-stickerbook/pull/177) [`d240ddf`](https://github.com/wethegit/preact-stickerbook/commit/d240ddf95bac58c91df590a275500da323542db7) Thanks [@liamegan](https://github.com/liamegan)! - Fix pressing a transparent part of a sticker:

  - The press now goes to the topmost sticker underneath that's opaque at that point. Before, z-indexes were compared as strings, so with 10 or more stickers it could pick the wrong one (`"10"` sorts before `"9"`).
  - Only that sticker is focused and reordered. Before, every sticker underneath received the press, so each one was focused and brought to the front in turn, which could lift a bottom sticker above the one on top.

- [#174](https://github.com/wethegit/preact-stickerbook/pull/174) [`befa1a9`](https://github.com/wethegit/preact-stickerbook/commit/befa1a95d71ccb64d054cfaa1eb0a4587366ba4a) Thanks [@liamegan](https://github.com/liamegan)! - `Sticker` no longer puts the `position`, `rotation` and `scale` props on its element as attributes (e.g. `position="[object Object]"`) when a saved sticker is spread onto it.

- [#171](https://github.com/wethegit/preact-stickerbook/pull/171) [`49c52f9`](https://github.com/wethegit/preact-stickerbook/commit/49c52f9338faa13d49969a846a8e2c80a3f337ef) Thanks [@liamegan](https://github.com/liamegan)! - Fix sticker export:

  - Stickers are drawn with WebGL2 directly; the `wtc-simplegl` dependency is removed. This also fixes exported stickers being drawn upside down when `wtc-simplegl` 1.1 is installed, which a fresh install of 5.1.0 resolves to.
  - Sticker textures are freed after drawing instead of leaking on every export.
  - Stickers without a `position`, `scale` or `rotation` (e.g. never moved, or exported straight after being added) are drawn centred, unrotated and at 0.3× their image size instead of throwing.
  - `exportStickerbook` rejects when the canvas can't be encoded, instead of never settling.
  - `exportStickerbook` rejects when either `outputWidth` or `outputHeight` is missing or not positive; before, only both being 0 was caught.

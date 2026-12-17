# Migrating to v6

v6 makes sticker data plain and consistent, so it can be saved as JSON and looks the same at any size. Most apps need only the changes in the first section.

## Breaking changes

### Positions are plain `{ x, y }` objects

`onPosition`, and so `onPositionSticker` and `StickerItem.position` from `useStickerbook`, now give a plain `{ x, y }` instead of a wtc-math `Vec2`.

A `Vec2` saves to JSON as `{}`, so in v5 saved positions were silently lost. If you called `Vec2` methods on a position, convert it first:

```ts
import { Vec2 } from "wtc-math"

const vector = new Vec2().resetToVector(position)
```

Positions you pass in (`initialPosition`, `StickerItem.position`, `patchSticker`) can still be a `Vec2`, or an `{ x, y }` object or `[x, y]` array. You no longer need wtc-math installed to work with positions.

### `defaultScale` uses the same unit as `initialScale`

`defaultScale` used to multiply the image's own pixel size. It now uses the same unit as `initialScale`, `onScale` and `StickerItem.scale`: half the sticker's shorter side as a fraction of the board's width. See [Stickers → Scale](./stickers#scale).

The default changed from `0.3` (image pixels) to `0.1`, which makes the shorter side 20% of the board's width. If you set `defaultScale`, convert it: for an image whose shorter side is `s` pixels, on a board displayed `w` pixels wide, the new value is `old × s / 2 / w`.

Saved `scale` values keep their meaning.

### Preact 10.15.1 or newer

The `preact` peer range is now `^10.15.1 || ^11.0.0`. The type declarations need `Dispatch` from `preact/hooks`, which 10.15.1 added.

### `StickerbookContextProps.position` is gone

The board no longer tracks its scroll position. Nothing in the library read it.

## Other changes you might notice

- **Preact 11** is supported.
- **Helpers don't throw for an unknown `id`.** `deleteSticker`, `reorderSticker` and `patchSticker` return the array unchanged, and none of the helpers change the arrays or stickers you pass in.
- **Backgrounds without a `type` cover the board** in the preview, as they always did in exports.
- **`onError`** reports sticker images that fail to load. Before, they stayed invisible with no error.
- **Stickers don't report placeholder values before their image loads.** With a slow image, v5 could overwrite a saved position with 0,0.
- **Exports are rendered with plain WebGL2**, which fixes stickers missing from very large exports, very large sticker images, and leaked GPU textures.
- **`controls`** locks a sticker's position, rotation or scale. `disableRotation` still works but is deprecated: use `controls: { rotate: false }`.
- **Exports can be JPEG or WebP** with `mimeType` and `quality`.
- **More types are exported**, including `UseStickerbookReturn`, `OverlayType` and `Vec2Like`, plus `DEFAULT_STICKER_SCALE` and the `ORDER_DIRECTIONS`, `OVERLAY_TYPES` and `EXPORT_FORMATS` constants.
- **The `LICENSE` file is ISC**, matching `package.json`.

The full list is in the [changelog](https://github.com/wethegit/preact-stickerbook/blob/main/CHANGELOG.md).

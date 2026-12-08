---
"@wethegit/preact-stickerbook": major
---

Positions are plain `{ x, y }` objects on the way out and any wtc-math `Vec2Like` on the way in.

`Vec2` keeps its components in private fields, so `JSON.stringify` and `structuredClone` turned a saved position into `{}`: stickers saved to localStorage or a server lost their positions without an error.

- `onPosition` (and so `onPositionSticker` and `StickerItem.position` from `useStickerbook`) now gives a plain `{ x, y }` in unit values instead of a `Vec2`. If you called `Vec2` methods on it, convert first: `new Vec2().resetToVector(position)`.
- `initialPosition`, `StickerItem.position` and `patchSticker` accept a `Vec2`, an `{ x, y }` object or an `[x, y]` array (`Vec2Like`, now re-exported from this package).
- wtc-math is still used internally; you no longer need to install it to work with positions.

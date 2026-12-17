---
"@wethegit/preact-stickerbook": patch
---

Fix sticker export:

- Stickers are drawn with WebGL2 directly; the `wtc-simplegl` dependency is removed. This also fixes exported stickers being drawn upside down when `wtc-simplegl` 1.1 is installed, which a fresh install of 5.1.0 resolves to.
- Sticker textures are freed after drawing instead of leaking on every export.
- Stickers without a `position`, `scale` or `rotation` (e.g. never moved, or exported straight after being added) are drawn centred, unrotated and at 0.3× their image size instead of throwing.
- `exportStickerbook` rejects when the canvas can't be encoded, instead of never settling.
- `exportStickerbook` rejects when either `outputWidth` or `outputHeight` is missing or not positive; before, only both being 0 was caught.

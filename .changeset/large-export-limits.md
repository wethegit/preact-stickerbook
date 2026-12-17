---
"@wethegit/preact-stickerbook": patch
---

Fix sticker export at GPU limits:

- Very large exports (past about 33 megapixels in Chrome, e.g. 8000×8000) no longer come out without stickers. The browser shrinks a WebGL canvas that big, so stickers are now drawn at the size it allows and scaled up to the output.
- Sticker images bigger than the GPU's texture limit (16384 px on most desktops, as low as 4096 on some phones) are scaled down to fit instead of being left out of the export.

---
"@wethegit/preact-stickerbook": minor
---

`exportStickerbook` can encode JPEG and WebP as well as PNG ([#112](https://github.com/wethegit/preact-stickerbook/issues/112)):

- `mimeType`: `"image/png"` (default), `"image/jpeg"` or `"image/webp"`, for `image` and `blob` exports. Exported as `EXPORT_MIME_TYPES`, with an `ExportMimeType` type.
- `quality`: `0` to `1`, for JPEG and WebP.
- `backgroundColor`: a CSS colour painted behind everything. JPEG exports default to white, since JPEG has no transparency (transparent areas would otherwise come out black).

Browsers fall back to PNG for types they can't encode (Safari can't encode WebP), so the export now rejects in that case instead of returning a PNG.

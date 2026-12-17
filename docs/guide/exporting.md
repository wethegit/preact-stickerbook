# Exporting

[`exportStickerbook`](/api/functions/exportStickerbook) draws the backgrounds, frames, stickers and foregrounds to a canvas at the size you ask for. Click **Export** to try it.

<PreactDemo demo="exporting" />

<<< @/demos/exporting.tsx

## Formats

`format` decides what the returned promise gives you:

| Format     | Result                                                                                                            |
| ---------- | ----------------------------------------------------------------------------------------------------------------- |
| `"image"`  | An object URL (`blob:...`) for an `<img>` or a download link. Call `URL.revokeObjectURL` when you're done with it |
| `"blob"`   | A `Blob`, for uploading or the Web Share API                                                                      |
| `"canvas"` | The canvas itself. Pass `canvas` to draw into one you already have                                                |

## Image type

`image` and `blob` exports are PNG unless you pass `mimeType`:

```ts
const photo = await exportStickerbook({
  ...book,
  outputWidth: 2000,
  outputHeight: 2000,
  format: "blob",
  mimeType: "image/jpeg",
  quality: 0.85,
})
```

| Option            | What it does                                                                                                                        |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `mimeType`        | `"image/png"` (default), `"image/jpeg"` or `"image/webp"`. The list is exported as `EXPORT_MIME_TYPES`                              |
| `quality`         | `0` to `1`, for JPEG and WebP. PNG ignores it. Leave it out to use the browser's default                                            |
| `backgroundColor` | A CSS colour painted behind everything. JPEG has no transparency, so JPEG exports default to `"#fff"`; other types stay transparent |

JPEG is usually much smaller than PNG for photo-like boards. Keep PNG when the board has transparent areas you need to keep.

Not every browser can encode every type: Safari can't encode WebP, for example. Browsers quietly fall back to PNG when they can't, so `exportStickerbook` checks what it got and rejects rather than giving you a PNG labelled as something else. If you offer WebP, catch that and retry with JPEG or PNG.

## Size

`outputWidth` and `outputHeight` are the export's size in pixels. You can export at any size: 500×500 for a preview and 2000×2000 for print give the same picture. Keep the same aspect ratio as the `Stickerbook`, or the result is stretched.

When the export's size differs from the board's, pass the `Stickerbook`'s `outputWidth` as `boardWidth`:

```ts
await exportStickerbook({
  ...book,
  outputWidth: 2000,
  outputHeight: 2000,
  boardWidth: 500, // the Stickerbook's outputWidth
  format: "blob",
})
```

Stickers, scenes, frames and foregrounds are all placed relative to the board, so they scale with the export on their own. [Pattern backgrounds](./overlays#background-types) are the exception: their tiles are the image's size in board pixels, and `boardWidth` is how the export knows how big the board's pixels are. Without it, the export assumes the board is the export's size and tiles come out relatively smaller in larger exports.

The demo above exports at twice the board's size.

Stickers are rendered with WebGL, so large and rotated stickers don't need huge intermediate canvases. Two browser limits still apply:

- Above roughly 33 megapixels, browsers give WebGL a smaller drawing buffer. The export still works, but stickers come out slightly softer than the backgrounds.
- Sticker images larger than the GPU's maximum texture size (16384px on most desktops, sometimes 4096px on older phones) are scaled down before drawing.

## Images from other sites

Every image is loaded with `crossOrigin="anonymous"`, so images on another domain must be served with CORS headers (`Access-Control-Allow-Origin`). Without them the browser won't let the image be drawn to a canvas: the sticker doesn't load, and an export that includes it fails. Same-origin images, data URLs and blob URLs always work.

## Errors

The promise rejects if `outputWidth`, `outputHeight` or `boardWidth` isn't a positive number, if `mimeType` or `quality` is invalid, if an image fails to load (the error names the URL), or if the browser can't create the image or can't encode the `mimeType` you asked for.

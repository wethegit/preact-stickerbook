# Exporting

[`exportStickerbook`](/api/functions/exportStickerbook) draws the backgrounds, frames, stickers and foregrounds to a canvas at the size you ask for. Click **Export** to try it.

<PreactDemo demo="exporting" />

<<< @/demos/exporting.tsx

## Formats

`format` decides what the returned promise gives you:

| Format     | Result                                                                                                            |
| ---------- | ----------------------------------------------------------------------------------------------------------------- |
| `"image"`  | An object URL (`blob:...`) for an `<img>` or a download link. Call `URL.revokeObjectURL` when you're done with it |
| `"blob"`   | A PNG `Blob`, for uploading or the Web Share API                                                                  |
| `"canvas"` | The canvas itself. Pass `canvas` to draw into one you already have                                                |

## Size

`outputWidth` and `outputHeight` are the export's size in pixels. Because sticker positions and scales are relative to the board, you can export at any size: 500×500 for a preview and 2000×2000 for print give the same picture. Keep the same aspect ratio as the `Stickerbook`, or the result is stretched.

Stickers are rendered with WebGL, so large and rotated stickers don't need huge intermediate canvases. Two browser limits still apply:

- Above roughly 33 megapixels, browsers give WebGL a smaller drawing buffer. The export still works, but stickers come out slightly softer than the backgrounds.
- Sticker images larger than the GPU's maximum texture size (16384px on most desktops, sometimes 4096px on older phones) are scaled down before drawing.

## Images from other sites

Every image is loaded with `crossOrigin="anonymous"`, so images on another domain must be served with CORS headers (`Access-Control-Allow-Origin`). Without them the browser won't let the image be drawn to a canvas: the sticker doesn't load, and an export that includes it fails. Same-origin images, data URLs and blob URLs always work.

## Errors

The promise rejects if `outputWidth` or `outputHeight` isn't a positive number, if an image fails to load (the error names the URL), or if the browser can't create the image.

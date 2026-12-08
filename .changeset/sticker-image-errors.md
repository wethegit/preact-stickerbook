---
"@wethegit/preact-stickerbook": minor
---

Report sticker images that fail to load:

- New `onError(error, id)` prop on `Sticker`, called when its `image` can't be loaded (e.g. a broken URL, or an image served without CORS headers). The sticker renders nothing. Without `onError` the error is logged to the console; before, the sticker stayed in its loading state with no sign of what went wrong.
- New `OnErrorHandler` type.
- If a sticker's `image` changes while the previous one is still loading, the previous image is ignored when it finishes.
- `loadUrlAsImage`, and so `exportStickerbook`, now rejects with an `Error` naming the URL instead of a bare `Event`.

---
"@wethegit/preact-stickerbook": minor
---

New `controls` on stickers turns off moving, rotating or scaling ([#9](https://github.com/wethegit/preact-stickerbook/issues/9)):

```tsx
<Sticker {...sticker} controls={{ position: false, rotate: false }} />
```

- `position: false` stops dragging, the arrow keys and the align/centre keys. The arrow keys then scroll the page as usual.
- `rotate: false` and `scale: false` apply to the corner handle and their keys. With both off, the handle is hidden.
- A locked sticker can still be focused, reordered and deleted.
- `controls` is part of `StickerItem`, so it's saved with the sticker. New `StickerControls` type.

`disableRotation` still works, as `controls: { rotate: false }`, but is deprecated.

---
"@wethegit/preact-stickerbook": patch
---

Fix stickers sometimes never rendering on first load, and drags dropping when the pointer moves quickly.

- `Stickerbook` measures itself on mount and follows its container with a `ResizeObserver` instead of debounced window `resize`/`scroll` listeners. This also picks up container-only resizes.
- `Sticker` captures the pointer while moving and rotating/scaling, and always commits the rotation when the interaction ends.
- Stickers rescale correctly across consecutive resizes of the same ratio.
- `StickerbookContextProps` no longer has a `position` field.

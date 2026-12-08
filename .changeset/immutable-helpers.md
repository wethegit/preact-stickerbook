---
"@wethegit/preact-stickerbook": patch
---

Sticker helpers are safer to use in state updaters:

- `deleteSticker`, `reorderSticker` and `patchSticker` no longer mutate the sticker objects they're given. Changed stickers are copied; unchanged stickers keep their identity.
- They return the original array, instead of throwing, when no sticker matches the `id`. Invalid `direction` and `prop` values still throw.
- `addSticker` gives new stickers unique ids via `crypto.randomUUID()` (with a fallback for non-secure contexts). Previously two stickers added in the same millisecond got the same id.
- Fixed a crash when deleting a sticker within 100ms of moving it.

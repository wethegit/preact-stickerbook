---
"@wethegit/preact-stickerbook": patch
---

Fix pressing a transparent part of a sticker:

- The press now goes to the topmost sticker underneath that's opaque at that point. Before, z-indexes were compared as strings, so with 10 or more stickers it could pick the wrong one (`"10"` sorts before `"9"`).
- Only that sticker is focused and reordered. Before, every sticker underneath received the press, so each one was focused and brought to the front in turn, which could lift a bottom sticker above the one on top.

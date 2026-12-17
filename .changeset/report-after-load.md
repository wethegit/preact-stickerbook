---
"@wethegit/preact-stickerbook": patch
---

A sticker no longer calls `onPosition`, `onScale` or `onRotate` before its image has loaded. With a slow image it used to report position 0,0, rotation 0 and a meaningless scale, overwriting the saved values, so the sticker could jump to the corner when it loaded.

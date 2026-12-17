---
"@wethegit/preact-stickerbook": major
---

`defaultScale` now uses the same unit as `initialScale`, `onScale` and `StickerItem.scale`: half the sticker's shorter side as a fraction of the stickerbook's width. The default is `0.1` (the shorter side spans 20% of the width), exported as `DEFAULT_STICKER_SCALE`.

Before, `defaultScale` was a multiplier of the image's own pixels, so a sticker's default size depended on the image's resolution and the screen width, and exports of never-scaled stickers didn't match what was on screen. Saved `scale` values keep their meaning; if you passed `defaultScale`, convert it to the new unit.

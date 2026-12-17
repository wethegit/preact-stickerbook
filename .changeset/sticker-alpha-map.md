---
"@wethegit/preact-stickerbook": patch
---

Lighter hit-testing for clicks on a sticker's transparent areas. Each sticker now reads its image's alpha channel once, at no more than 256 px on its longest side, and keeps that instead of a full-size canvas copy of the image (64 KB at most, where a 2000×2000 sticker used to hold 16 MB). It also no longer creates a throwaway canvas on every render. Images whose pixels can't be read are treated as opaque instead of throwing.

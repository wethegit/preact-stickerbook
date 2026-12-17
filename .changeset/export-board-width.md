---
"@wethegit/preact-stickerbook": minor
---

`exportStickerbook` takes an optional `boardWidth`: the `outputWidth` of the `Stickerbook` being exported. Pattern backgrounds tile at their image's size in board pixels, so exports at a different size from the board used to tile them at the wrong scale (three times too small in a 3× export, for example). With `boardWidth`, they keep their size relative to the board. It defaults to `outputWidth`, which is the old behaviour.

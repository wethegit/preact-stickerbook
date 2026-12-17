import { describe, expect, it } from "vitest"

import { toImageScale, toStickerScale } from "./scale"

describe("sticker scale", () => {
  it("is the same fraction of the board at any board or image size", () => {
    // [board width, image width, image height]
    const cases = [
      [400, 300, 100],
      [2000, 300, 100],
      [400, 4000, 3000],
    ]

    for (const [board, w, h] of cases) {
      const imageScale = toImageScale(0.1, board, w, h)
      // half the shorter side, as drawn, over the board width
      expect((Math.min(w, h) * imageScale * 0.5) / board).toBeCloseTo(0.1, 10)
    }
  })

  it("round-trips through toStickerScale", () => {
    const imageScale = toImageScale(0.25, 640, 120, 80)
    expect(toStickerScale(imageScale, 640, 120, 80)).toBeCloseTo(0.25, 10)
  })
})

import { describe, expect, it } from "vitest"
import { act, renderHook } from "@testing-library/preact"
import { Vec2 } from "wtc-math"

import { useStickerbook } from "./use-stickerbook"

const initialStickers = () => [
  { id: "a", image: "a.png", order: 0 },
  { id: "b", image: "b.png", order: 1 },
]

describe("useStickerbook", () => {
  it("starts from the initial items", () => {
    const frames = [{ image: "frame.png" }]
    const { result } = renderHook(() =>
      useStickerbook({
        initialStickers: initialStickers(),
        initialFrames: frames,
      })
    )

    expect(result.current.stickers.map((s) => s.id)).toEqual(["a", "b"])
    expect(result.current.frames).toBe(frames)
    expect(result.current.backgrounds).toEqual([])
    expect(result.current.foregrounds).toEqual([])
  })

  it("adds, reorders and deletes stickers", () => {
    const { result } = renderHook(() =>
      useStickerbook({ initialStickers: initialStickers() })
    )

    act(() => result.current.onAddSticker({ image: "c.png" }))
    expect(result.current.stickers).toHaveLength(3)

    act(() => result.current.onReorderSticker("down", true, "b"))
    expect(result.current.stickers.find((s) => s.id === "b")?.order).toBe(0)

    act(() => result.current.onDeleteSticker("a"))
    expect(result.current.stickers.map((s) => s.id)).not.toContain("a")
  })

  it("records position, scale and rotation", () => {
    const { result } = renderHook(() =>
      useStickerbook({ initialStickers: initialStickers() })
    )
    const position = new Vec2(0.5, 0.5)

    act(() => {
      result.current.onPositionSticker(position, "a")
      result.current.onScaleSticker(0.2, "a")
      result.current.onRotateSticker(1, "a")
    })

    expect(result.current.stickers[0]).toMatchObject({
      position,
      scale: 0.2,
      rotation: 1,
    })
  })

  it("keeps handler identities stable across renders", () => {
    const { result } = renderHook(() =>
      useStickerbook({ initialStickers: initialStickers() })
    )
    const before = result.current

    act(() => result.current.onScaleSticker(0.4, "a"))

    expect(result.current.onScaleSticker).toBe(before.onScaleSticker)
    expect(result.current.onDeleteSticker).toBe(before.onDeleteSticker)
    expect(result.current.onReorderSticker).toBe(before.onReorderSticker)
  })
})

import { describe, expect, it, vi } from "vitest"

import type { StickerItem } from "../types"
import { addSticker } from "./addSticker"
import { createId } from "./createId"
import { deleteSticker } from "./deleteSticker"
import { exportStickerbook } from "./exportStickerbook"
import { loadUrlAsImage } from "./loadUrlAsImage"
import { patchSticker } from "./patchSticker"
import { reorderSticker } from "./reorderSticker"

/** `count` stickers with ids `s0…sN` and orders `0…N` */
function makeStickers(count: number): StickerItem[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `s${i}`,
    image: `sticker-${i}.png`,
    order: i,
  }))
}

/** sticker ids sorted by their `order`, bottom to top */
function stack(stickers: StickerItem[]): string[] {
  return [...stickers].sort((a, b) => a.order - b.order).map((s) => s.id)
}

describe("addSticker", () => {
  it("appends the sticker on top of the stack with an id", () => {
    const stickers = makeStickers(2)

    const result = addSticker({ stickers, sticker: { image: "new.png" } })

    expect(result).toHaveLength(3)
    expect(result[2]).toMatchObject({ image: "new.png", order: 2 })
    expect(result[2].id).toEqual(expect.any(String))
  })

  it("does not change the array it was given", () => {
    const stickers = makeStickers(2)

    addSticker({ stickers, sticker: { image: "new.png" } })

    expect(stickers).toHaveLength(2)
  })

  it("defaults to an empty stack", () => {
    const result = addSticker({
      stickers: undefined as unknown as StickerItem[],
      sticker: { image: "new.png" },
    })

    expect(result).toEqual([
      expect.objectContaining({ image: "new.png", order: 0 }),
    ])
  })

  it("throws without a sticker", () => {
    expect(() =>
      addSticker({
        stickers: [],
        sticker: undefined as unknown as StickerItem,
      })
    ).toThrow()
  })

  it("gives stickers added in the same millisecond unique ids", () => {
    vi.spyOn(Date, "now").mockReturnValue(1_700_000_000_000)

    const once = addSticker({ stickers: [], sticker: { image: "a.png" } })
    const twice = addSticker({ stickers: once, sticker: { image: "b.png" } })

    expect(twice[0].id).not.toBe(twice[1].id)
  })
})

describe("createId", () => {
  it("returns unique ids", () => {
    const ids = new Set(Array.from({ length: 100 }, createId))

    expect(ids.size).toBe(100)
  })

  it("still returns unique ids without crypto.randomUUID (plain http)", () => {
    vi.stubGlobal("crypto", {})
    vi.spyOn(Date, "now").mockReturnValue(1_700_000_000_000)

    try {
      const ids = new Set(Array.from({ length: 100 }, createId))

      expect(ids.size).toBe(100)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe("deleteSticker", () => {
  it("removes the sticker and closes the gap in the stack", () => {
    const result = deleteSticker({ stickers: makeStickers(3), id: "s1" })

    expect(result.map((s) => s.id)).toEqual(["s0", "s2"])
    expect(result.map((s) => s.order)).toEqual([0, 1])
  })

  it("leaves stickers below the deleted one alone", () => {
    const result = deleteSticker({ stickers: makeStickers(3), id: "s2" })

    expect(result.map((s) => s.order)).toEqual([0, 1])
  })

  // a delayed or repeated delete runs inside a state updater, so it must not throw
  it("returns the same array for an unknown id or an empty stack", () => {
    const stickers = makeStickers(2)
    const empty: StickerItem[] = []

    expect(deleteSticker({ stickers, id: "missing" })).toBe(stickers)
    expect(deleteSticker({ stickers: empty, id: "s0" })).toBe(empty)
  })

  it("does not mutate the stickers it was given", () => {
    const stickers = makeStickers(3)

    deleteSticker({ stickers, id: "s0" })

    expect(stickers.map((s) => s.order)).toEqual([0, 1, 2])
  })

  it("keeps stickers that didn't move as the same objects", () => {
    const stickers = makeStickers(3)

    const result = deleteSticker({ stickers, id: "s1" })

    expect(result[0]).toBe(stickers[0])
    expect(result[1]).not.toBe(stickers[2])
  })
})

describe("reorderSticker", () => {
  it.each([
    { id: "s1", direction: "up", extreme: false, expected: "s0 s2 s1 s3" },
    { id: "s1", direction: "up", extreme: true, expected: "s0 s2 s3 s1" },
    { id: "s2", direction: "down", extreme: false, expected: "s0 s2 s1 s3" },
    { id: "s2", direction: "down", extreme: true, expected: "s2 s0 s1 s3" },
  ] as const)(
    "moves $id $direction (extreme: $extreme)",
    ({ id, direction, extreme, expected }) => {
      const result = reorderSticker({
        stickers: makeStickers(4),
        id,
        direction,
        extreme,
      })

      expect(stack(result).join(" ")).toBe(expected)
    }
  )

  it("always leaves a contiguous stack of orders", () => {
    for (const id of ["s0", "s1", "s2", "s3"]) {
      for (const direction of ["up", "down"] as const) {
        for (const extreme of [true, false]) {
          const result = reorderSticker({
            stickers: makeStickers(4),
            id,
            direction,
            extreme,
          })

          expect(result.map((s) => s.order).sort()).toEqual([0, 1, 2, 3])
        }
      }
    }
  })

  it("returns the same array when the sticker can't move further", () => {
    const stickers = makeStickers(3)

    expect(
      reorderSticker({ stickers, id: "s2", direction: "up", extreme: false })
    ).toBe(stickers)
    expect(
      reorderSticker({ stickers, id: "s0", direction: "down", extreme: true })
    ).toBe(stickers)
  })

  it("returns the same array for an unknown id", () => {
    const stickers = makeStickers(2)

    expect(
      reorderSticker({
        stickers,
        id: "missing",
        direction: "up",
        extreme: false,
      })
    ).toBe(stickers)
  })

  it("throws for an unknown direction", () => {
    const stickers = makeStickers(2)

    expect(() =>
      reorderSticker({
        stickers,
        id: "s0",
        direction: "sideways" as "up",
        extreme: false,
      })
    ).toThrow()
  })

  it("does not mutate the stickers it was given", () => {
    const stickers = makeStickers(3)

    reorderSticker({ stickers, id: "s0", direction: "up", extreme: true })

    expect(stickers.map((s) => s.order)).toEqual([0, 1, 2])
  })

  it("keeps stickers that didn't move as the same objects", () => {
    const stickers = makeStickers(4)

    const result = reorderSticker({
      stickers,
      id: "s1",
      direction: "up",
      extreme: false,
    })

    expect(result[0]).toBe(stickers[0])
    expect(result[3]).toBe(stickers[3])
  })
})

describe("patchSticker", () => {
  it.each([
    { prop: "scale", value: 0.5 },
    { prop: "rotation", value: 1.2 },
    { prop: "position", value: { x: 0.25, y: 0.75 } },
  ] as const)("updates $prop on the matching sticker only", (patch) => {
    const result = patchSticker({
      stickers: makeStickers(2),
      id: "s1",
      ...patch,
    })

    expect(result[1][patch.prop]).toEqual(patch.value)
    expect(result[0][patch.prop]).toBeUndefined()
  })

  // delayed position/scale/rotation callbacks can arrive after a delete
  it("returns the same array for an unknown id", () => {
    const stickers = makeStickers(1)

    expect(
      patchSticker({ stickers, id: "missing", prop: "scale", value: 1 })
    ).toBe(stickers)
  })

  it("throws for an unknown prop", () => {
    const stickers = makeStickers(1)

    expect(() =>
      patchSticker({ stickers, id: "s0", prop: "order" as "scale", value: 1 })
    ).toThrow()
  })

  it("does not mutate the stickers it was given", () => {
    const stickers = makeStickers(2)

    const result = patchSticker({ stickers, id: "s0", prop: "scale", value: 2 })

    expect(stickers[0].scale).toBeUndefined()
    expect(result[1]).toBe(stickers[1])
  })
})

describe("exportStickerbook", () => {
  it("rejects an unknown format", async () => {
    await expect(
      exportStickerbook({
        outputWidth: 100,
        outputHeight: 100,
        format: "gif" as "image",
      })
    ).rejects.toThrow(/format/)
  })

  it.each([
    [0, 0],
    [100, 0],
    [0, 100],
    [-1, 100],
    [Number.NaN, 100],
  ])("rejects an output size of %s × %s", async (outputWidth, outputHeight) => {
    await expect(
      exportStickerbook({ outputWidth, outputHeight, format: "canvas" })
    ).rejects.toThrow(/outputWidth/)
  })

  it("rejects a non-positive boardWidth", async () => {
    await expect(
      exportStickerbook({
        outputWidth: 100,
        outputHeight: 100,
        boardWidth: 0,
        format: "canvas",
      })
    ).rejects.toThrow(/boardWidth/)
  })

  describe("pattern backgrounds", () => {
    // happy-dom has no 2D canvas: record what each context draws
    function mockCanvas() {
      class FakeContext {
        drawImage = vi.fn()
        createPattern = vi.fn(() => ({}))
        fillRect = vi.fn()
        fillStyle: unknown = null
      }
      vi.stubGlobal("CanvasRenderingContext2D", FakeContext)
      const contexts: FakeContext[] = []
      vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
        () => {
          const context = new FakeContext()
          contexts.push(context)
          return context as never
        }
      )
      // a 100 × 80 pattern tile
      vi.stubGlobal(
        "Image",
        class {
          width = 100
          height = 80
          crossOrigin = ""
          onload: ((e: { target: unknown }) => void) | null = null
          set src(_: string) {
            setTimeout(() => this.onload?.({ target: this }))
          }
        }
      )
      // the size each tile was drawn at, before it became a pattern
      return () =>
        contexts
          .flatMap((context) => context.drawImage.mock.calls)
          .filter((args) => args.length === 5)
          .map(([, , , width, height]) => [width, height])
    }

    const backgrounds = [{ image: "tile.png", type: "pattern" as const }]

    it("tiles at the image's own size by default", async () => {
      const tileSizes = mockCanvas()
      await exportStickerbook({
        backgrounds,
        outputWidth: 500,
        outputHeight: 500,
        format: "canvas",
      })
      expect(tileSizes()).toEqual([[100, 80]])
    })

    it("scales tiles with the export when given the boardWidth", async () => {
      const tileSizes = mockCanvas()
      await exportStickerbook({
        backgrounds,
        outputWidth: 1500,
        outputHeight: 1500,
        boardWidth: 500,
        format: "canvas",
      })
      // three times the board's size, so three times the tile
      expect(tileSizes()).toEqual([[300, 240]])
    })
  })

  it("rejects when the canvas can't be encoded", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
      // browsers call back asynchronously
      (callback) => void setTimeout(() => callback(null))
    )

    await expect(
      exportStickerbook({ outputWidth: 10, outputHeight: 10, format: "blob" })
    ).rejects.toThrow(/blob/)
  })

  it("resolves with the encoded blob", async () => {
    const blob = new Blob(["png"], { type: "image/png" })
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
      (callback) => void setTimeout(() => callback(blob))
    )

    await expect(
      exportStickerbook({ outputWidth: 10, outputHeight: 10, format: "blob" })
    ).resolves.toBe(blob)
  })

  describe("image type", () => {
    // happy-dom has no 2D canvas or encoder: record fills, and encode as the
    // requested type unless it's one the "browser" can't (falls back to PNG)
    function mockEncoder({ unsupported = [] as string[] } = {}) {
      const context = { fillStyle: "", fillRect: vi.fn() }
      vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
        context as never
      )
      const toBlob = vi
        .spyOn(HTMLCanvasElement.prototype, "toBlob")
        .mockImplementation((callback, type = "image/png") => {
          const encoded = unsupported.includes(type) ? "image/png" : type
          setTimeout(() => callback(new Blob(["x"], { type: encoded })))
        })
      return { context, toBlob }
    }

    const size = { outputWidth: 10, outputHeight: 10 }

    it("encodes PNG by default, with no background fill", async () => {
      const { context, toBlob } = mockEncoder()
      const blob = await exportStickerbook({ ...size, format: "blob" })
      expect(blob.type).toBe("image/png")
      expect(toBlob).toHaveBeenCalledWith(
        expect.any(Function),
        "image/png",
        undefined
      )
      expect(context.fillRect).not.toHaveBeenCalled()
    })

    it("passes the type and quality to the encoder", async () => {
      const { toBlob } = mockEncoder()
      const blob = await exportStickerbook({
        ...size,
        format: "blob",
        mimeType: "image/webp",
        quality: 0.8,
      })
      expect(blob.type).toBe("image/webp")
      expect(toBlob).toHaveBeenCalledWith(
        expect.any(Function),
        "image/webp",
        0.8
      )
    })

    it("fills JPEG exports with white, since JPEG has no transparency", async () => {
      const { context } = mockEncoder()
      await exportStickerbook({
        ...size,
        format: "blob",
        mimeType: "image/jpeg",
      })
      expect(context.fillStyle).toBe("#fff")
      expect(context.fillRect).toHaveBeenCalledWith(0, 0, 10, 10)
    })

    it("fills with the given backgroundColor", async () => {
      const { context } = mockEncoder()
      await exportStickerbook({
        ...size,
        format: "blob",
        mimeType: "image/jpeg",
        backgroundColor: "#123456",
      })
      expect(context.fillStyle).toBe("#123456")
    })

    it("rejects a type the browser can't encode instead of returning a PNG", async () => {
      mockEncoder({ unsupported: ["image/webp"] })
      await expect(
        exportStickerbook({ ...size, format: "blob", mimeType: "image/webp" })
      ).rejects.toThrow(/image\/webp/)
    })

    it("rejects an unknown type", async () => {
      await expect(
        exportStickerbook({
          ...size,
          format: "blob",
          mimeType: "image/jpg" as "image/jpeg",
        })
      ).rejects.toThrow(/mimeType/)
    })

    it.each([-0.1, 1.1, Number.NaN])("rejects a quality of %s", async (q) => {
      await expect(
        exportStickerbook({ ...size, format: "blob", quality: q })
      ).rejects.toThrow(/quality/)
    })
  })
})

describe("loadUrlAsImage", () => {
  function mockImageError() {
    vi.stubGlobal(
      "Image",
      class {
        onerror: ((e: Event) => void) | null = null
        set src(_: string) {
          setTimeout(() => this.onerror?.(new Event("error")))
        }
      }
    )
  }

  it("rejects with an Error naming the URL", async () => {
    mockImageError()

    await expect(loadUrlAsImage("missing.png")).rejects.toThrow(
      "Failed to load image: missing.png"
    )
  })

  it("shortens long data URLs in the message", async () => {
    mockImageError()
    const url = `data:image/png;base64,${"A".repeat(5000)}`

    const error = await loadUrlAsImage(url).catch((e: Error) => e)

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message.length).toBeLessThan(200)
  })
})

import { describe, expect, it, vi } from "vitest"

import { ALPHA_MAP_MAX_SIZE, alphaAt, createAlphaMap } from "./alphaMap"

/**
 * happy-dom has no 2D canvas: this one reports `alphaOf(x, y)` for each
 * pixel of whatever size the canvas is
 */
function mockCanvas(alphaOf: (x: number, y: number) => number) {
  const drawImage = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    function (this: HTMLCanvasElement) {
      return {
        drawImage,
        getImageData: (_x: number, _y: number, w: number, h: number) => {
          const data = new Uint8ClampedArray(w * h * 4)
          for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++)
              data[(y * w + x) * 4 + 3] = alphaOf(x, y)
          expect([w, h]).toEqual([this.width, this.height])
          return { data }
        },
      }
    } as never
  )
  return { drawImage }
}

const image = (width: number, height: number) =>
  ({ width, height }) as HTMLImageElement

describe("createAlphaMap", () => {
  it("keeps a small image at full resolution", () => {
    // left half transparent, right half opaque
    mockCanvas((x) => (x < 2 ? 0 : 255))

    const map = createAlphaMap(image(4, 2))!

    expect([map.width, map.height]).toEqual([4, 2])
    expect(Array.from(map.alpha)).toEqual([0, 0, 255, 255, 0, 0, 255, 255])
  })

  it("scales a large image down to the maximum size", () => {
    const { drawImage } = mockCanvas(() => 255)
    const img = image(2000, 1000)

    const map = createAlphaMap(img)!

    expect([map.width, map.height]).toEqual([ALPHA_MAP_MAX_SIZE, 128])
    expect(map.alpha).toHaveLength(ALPHA_MAP_MAX_SIZE * 128)
    expect(drawImage).toHaveBeenCalledWith(img, 0, 0, ALPHA_MAP_MAX_SIZE, 128)
  })

  it("gives up on images it isn't allowed to read", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage: vi.fn(),
      getImageData: () => {
        throw new DOMException("tainted", "SecurityError")
      },
    } as never)

    expect(createAlphaMap(image(10, 10))).toBeNull()
  })

  it("gives up on an image with no size", () => {
    expect(createAlphaMap(image(0, 10))).toBeNull()
  })
})

describe("alphaAt", () => {
  it("looks up a point in the original image's pixels", () => {
    // a 1000×500 image mapped at 256×128: transparent left half
    mockCanvas((x) => (x < 128 ? 0 : 255))
    const map = createAlphaMap(image(1000, 500))

    expect(alphaAt(map, 100, 250)).toBe(0)
    expect(alphaAt(map, 900, 250)).toBe(255)
    expect(alphaAt(map, 999.9, 499.9)).toBe(255)
  })

  it("treats points outside the image as transparent", () => {
    mockCanvas(() => 255)
    const map = createAlphaMap(image(100, 100))

    for (const [x, y] of [
      [-1, 50],
      [50, -1],
      [100, 50],
      [50, 100],
    ])
      expect(alphaAt(map, x, y)).toBe(0)
  })

  it("treats an image without a map as opaque", () => {
    expect(alphaAt(null, 10, 10)).toBe(255)
  })
})

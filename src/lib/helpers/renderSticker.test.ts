import { beforeEach, describe, expect, it, vi } from "vitest"
import { Vec2, type Vec2Like } from "wtc-math"

import { DEFAULT_STICKER_SCALE } from "./scale"

import type { StickerItem } from "../types"
import { renderSticker } from "./renderSticker"

/**
 * happy-dom has no WebGL, so this stands in for a WebGL2 context: every
 * method is a mock, and the few whose results matter return something useful.
 */
function createFakeGL({
  maxTextureSize = 16384,
  maxBufferPixels = Infinity,
}: { maxTextureSize?: number; maxBufferPixels?: number } = {}) {
  const textures = new Set<object>()
  let canvas: HTMLCanvasElement | undefined
  /** Like Chrome: past the budget, the buffer shrinks keeping its aspect */
  const buffer = () => {
    const { width = 0, height = 0 } = canvas ?? {}
    const k = Math.min(1, Math.sqrt(maxBufferPixels / (width * height)))
    return [Math.floor(width * k), Math.floor(height * k)]
  }
  const methods: Record<string, unknown> = {
    getParameter: vi.fn((name: string) =>
      name === "MAX_TEXTURE_SIZE" ? maxTextureSize : null
    ),
    isContextLost: vi.fn(() => gl !== current),
    getShaderParameter: vi.fn(() => true),
    getProgramParameter: vi.fn(() => true),
    getUniformLocation: vi.fn((_program, name: string) => ({ name })),
    createTexture: vi.fn(() => {
      const texture = {}
      textures.add(texture)
      return texture
    }),
    deleteTexture: vi.fn((texture: object) => textures.delete(texture)),
  }
  const gl = new Proxy(methods, {
    get(target, prop: string) {
      if (prop === "drawingBufferWidth") return buffer()[0]
      if (prop === "drawingBufferHeight") return buffer()[1]
      // constants such as gl.TEXTURE_2D
      if (/^[A-Z0-9_]+$/.test(prop)) return prop
      target[prop] ??= vi.fn(() => ({}))
      return target[prop]
    },
  }) as unknown as WebGL2RenderingContext
  const attach = (c: HTMLCanvasElement) => (canvas = c)
  return { gl, textures, attach }
}

let current: WebGL2RenderingContext
let fake: ReturnType<typeof createFakeGL>

beforeEach(() => {
  // A new context per test; the previous one reports itself as lost, so the
  // renderer has to rebuild
  fake = createFakeGL()
  current = fake.gl
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    function (this: HTMLCanvasElement, type: string) {
      if (type === "webgl2") {
        fake.attach(this)
        return fake.gl
      }
      if (type === "2d") return { drawImage: vi.fn() }
      return null
    } as never
  )
})

/** Starts a new context, e.g. with different limits */
function useFakeGL(options: Parameters<typeof createFakeGL>[0]) {
  fake = createFakeGL(options)
  current = fake.gl
}

const image = { width: 200, height: 100 } as HTMLImageElement

const sticker = (props: Partial<StickerItem> = {}): StickerItem => ({
  id: "s0",
  image: "sticker.png",
  order: 0,
  ...props,
})

/** The `u_transform` uploaded by the last render */
const lastTransform = () =>
  Array.from(
    vi.mocked(fake.gl.uniformMatrix3fv).mock.lastCall![2] as Float32Array
  )

describe("renderSticker", () => {
  it("draws onto a canvas of the requested size", () => {
    const canvas = renderSticker(
      sticker({ position: new Vec2(0.5, 0.5), scale: 0.2, rotation: 0 }),
      image,
      [400, 300]
    )

    expect(canvas.width).toBe(400)
    expect(canvas.height).toBe(300)
    expect(fake.gl.drawArrays).toHaveBeenCalledTimes(1)
  })

  it("deletes every texture it creates", () => {
    for (let i = 0; i < 3; i++)
      renderSticker(sticker({ rotation: i }), image, [400, 300])

    expect(fake.gl.createTexture).toHaveBeenCalledTimes(3)
    expect(fake.textures.size).toBe(0)
  })

  it("falls back to defaults for a sticker that was never moved, scaled or rotated", () => {
    expect(() => renderSticker(sticker(), image, [400, 300])).not.toThrow()
    const withDefaults = lastTransform()

    // the defaults: centred, unrotated, at the same default scale as Sticker
    renderSticker(
      sticker({
        position: new Vec2(0.5, 0.5),
        rotation: 0,
        scale: DEFAULT_STICKER_SCALE,
      }),
      image,
      [400, 300]
    )

    expect(withDefaults).toEqual(
      lastTransform().map((n) => expect.closeTo(n, 10))
    )
  })

  it("treats NaN like a missing value", () => {
    renderSticker(sticker(), image, [400, 300])
    const withDefaults = lastTransform()

    renderSticker(
      sticker({
        // a plain object: Vec2 turns NaN into 0
        position: { x: Number.NaN, y: 0.5 },
        rotation: Number.NaN,
        scale: Number.NaN,
      }),
      image,
      [400, 300]
    )

    expect(lastTransform()).toEqual(withDefaults)
  })

  it("accepts any Vec2Like position", () => {
    renderSticker(
      sticker({ position: new Vec2(0.25, 0.75) }),
      image,
      [400, 300]
    )
    const fromVec2 = lastTransform()

    const positions: Vec2Like[] = [{ x: 0.25, y: 0.75 }, [0.25, 0.75]]
    for (const position of positions) {
      renderSticker(sticker({ position }), image, [400, 300])
      expect(lastTransform()).toEqual(fromVec2)
    }
  })

  it("draws a NaN array position at the default", () => {
    renderSticker(sticker({}), image, [400, 300])
    const withDefaults = lastTransform()

    renderSticker(sticker({ position: [Number.NaN, 0.5] }), image, [400, 300])

    expect(lastTransform()).toEqual(withDefaults)
  })

  it("rebuilds its context after the old one is lost", () => {
    renderSticker(sticker(), image, [400, 300])
    const first = fake.gl

    useFakeGL({})
    renderSticker(sticker(), image, [400, 300])

    expect(first.drawArrays).toHaveBeenCalledTimes(1)
    expect(fake.gl.drawArrays).toHaveBeenCalledTimes(1)
  })
  it("shrinks the canvas to the drawing buffer the browser gave it", () => {
    renderSticker(sticker(), image, [8000, 8000])
    const unlimited = lastTransform()

    // Chrome's budget for a resized WebGL canvas: 8000² comes back as 5760²
    useFakeGL({ maxBufferPixels: 5760 * 5760 })
    const canvas = renderSticker(sticker(), image, [8000, 8000])

    expect([canvas.width, canvas.height]).toEqual([5760, 5760])
    expect(fake.gl.viewport).toHaveBeenLastCalledWith(0, 0, 5760, 5760)
    // still positioned in output pixels
    expect(fake.gl.uniform2f).toHaveBeenLastCalledWith(
      expect.anything(),
      8000,
      8000
    )
    expect(lastTransform()).toEqual(unlimited)
  })

  it("scales images bigger than the texture limit down to fit", () => {
    const wide = { width: 5000, height: 20 } as HTMLImageElement
    const props = { position: new Vec2(0.5, 0.5), rotation: 1, scale: 0.01 }

    renderSticker(sticker(props), wide, [400, 300])
    const unlimited = lastTransform()
    expect(vi.mocked(fake.gl.texImage2D).mock.lastCall![5]).toBe(wide)

    useFakeGL({ maxTextureSize: 4096 })
    renderSticker(sticker(props), wide, [400, 300])

    const uploaded = vi.mocked(fake.gl.texImage2D).mock
      .lastCall![5] as unknown as HTMLCanvasElement
    expect([uploaded.width, uploaded.height]).toEqual([4096, 16])
    // only the texture resolution changes, not the sticker's size or placement
    expect(lastTransform()).toEqual(unlimited)
  })
})

import { beforeEach, describe, expect, it, vi } from "vitest"
import { Vec2 } from "wtc-math"

import type { StickerItem } from "../types"
import { renderSticker } from "./renderSticker"

/**
 * happy-dom has no WebGL, so this stands in for a WebGL2 context: every
 * method is a mock, and the few whose results matter return something useful.
 */
function createFakeGL() {
  const textures = new Set<object>()
  const methods: Record<string, unknown> = {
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
      // constants such as gl.TEXTURE_2D
      if (/^[A-Z0-9_]+$/.test(prop)) return prop
      target[prop] ??= vi.fn(() => ({}))
      return target[prop]
    },
  }) as unknown as WebGL2RenderingContext
  return { gl, textures }
}

let current: WebGL2RenderingContext
let fake: ReturnType<typeof createFakeGL>

beforeEach(() => {
  // A new context per test; the previous one reports itself as lost, so the
  // renderer has to rebuild
  fake = createFakeGL()
  current = fake.gl
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((
    type: string
  ) => (type === "webgl2" ? fake.gl : null)) as never)
})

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

    // the defaults: centred, unrotated, 0.3× the image size
    const scale = (0.3 * Math.min(image.width, image.height) * 0.5) / 400
    renderSticker(
      sticker({ position: new Vec2(0.5, 0.5), rotation: 0, scale }),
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
        position: { x: Number.NaN, y: 0.5 } as Vec2,
        rotation: Number.NaN,
        scale: Number.NaN,
      }),
      image,
      [400, 300]
    )

    expect(lastTransform()).toEqual(withDefaults)
  })

  it("accepts a plain { x, y } position", () => {
    renderSticker(
      sticker({ position: new Vec2(0.25, 0.75) }),
      image,
      [400, 300]
    )
    const fromVec2 = lastTransform()

    renderSticker(
      sticker({ position: { x: 0.25, y: 0.75 } as Vec2 }),
      image,
      [400, 300]
    )

    expect(lastTransform()).toEqual(fromVec2)
  })

  it("rebuilds its context after the old one is lost", () => {
    renderSticker(sticker(), image, [400, 300])
    const first = fake.gl

    fake = createFakeGL()
    current = fake.gl
    renderSticker(sticker(), image, [400, 300])

    expect(first.drawArrays).toHaveBeenCalledTimes(1)
    expect(fake.gl.drawArrays).toHaveBeenCalledTimes(1)
  })
})

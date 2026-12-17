import { afterEach, describe, expect, it, vi } from "vitest"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/preact"

import { Vec2 } from "wtc-math"

import { Stickerbook } from "./stickerbook"
import { Sticker } from "./sticker"
import { DEFAULT_STICKER_SCALE } from "./helpers/scale"
import type { StickerProps } from "./types"

/**
 * happy-dom doesn't load images, so this stands in for `Image`: a URL
 * containing `broken` fails, one containing `slow` loads after 20ms, one
 * containing `pending` never loads, and anything else loads on the next tick,
 * at the size `sizeOf` gives
 */
function mockImageLoad(
  sizeOf: (src: string) => [number, number] = () => [100, 100]
) {
  vi.stubGlobal(
    "Image",
    class {
      width = 0
      height = 0
      crossOrigin = ""
      onload: ((e: { target: unknown }) => void) | null = null
      onerror: (() => void) | null = null
      private url = ""
      get src() {
        return this.url
      }
      set src(src: string) {
        this.url = src
        ;[this.width, this.height] = sizeOf(src)
        if (src.includes("pending")) return
        setTimeout(
          () =>
            src.includes("broken")
              ? this.onerror?.()
              : this.onload?.({ target: this }),
          src.includes("slow") ? 20 : 0
        )
      }
    }
  )
}

/**
 * happy-dom has no 2D canvas; the sticker only uses one to read its image's
 * alpha. Images whose URL contains `clear` are fully transparent.
 */
function mockCanvas2D() {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => {
    let src = ""
    return {
      drawImage: (image: { src: string }) => (src = image.src),
      getImageData: (_x: number, _y: number, w: number, h: number) => ({
        data: new Uint8ClampedArray(w * h * 4).fill(
          src.includes("clear") ? 0 : 255
        ),
      }),
    } as never
  })
}

// happy-dom doesn't implement this; tests that need it stub its result
document.elementsFromPoint ??= () => []

/** happy-dom does no layout, so give every element a width */
function mockWidth(width: number) {
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(width)
}

afterEach(cleanup)

describe("Stickerbook", () => {
  it("renders backgrounds, frames and foregrounds", () => {
    const { container } = render(
      <Stickerbook
        backgrounds={[{ image: "bg-1.png" }, { image: "bg-2.png" }]}
        frames={[{ image: "frame.png", alt: "Frame" }]}
        foregrounds={[{ image: "fg.png" }]}
      />
    )

    expect(
      container.querySelectorAll("[data-stickerbook-background]")
    ).toHaveLength(2)
    expect(screen.getByAltText("Frame")).toHaveProperty(
      "src",
      expect.stringContaining("frame.png")
    )
    expect(
      container.querySelectorAll("[data-stickerbook-foreground]")
    ).toHaveLength(1)
  })

  it("skips items without an image", () => {
    const { container } = render(
      <Stickerbook
        backgrounds={[{ image: "" }]}
        frames={[{ image: "" }]}
        foregrounds={[{ image: "" }]}
      />
    )

    expect(
      container.querySelector(
        "[data-stickerbook-background], [data-stickerbook-frame], [data-stickerbook-foreground]"
      )
    ).toBeNull()
  })

  it("tiles only `pattern` backgrounds; untyped ones cover like `scene`", async () => {
    mockImageLoad(() => [100, 50])
    mockWidth(400)

    const { container } = render(
      <Stickerbook
        outputWidth={800}
        outputHeight={400}
        backgrounds={[
          { image: "untyped.png" },
          { image: "scene.png", type: "scene" },
          { image: "pattern.png", type: "pattern" },
        ]}
      />
    )
    const [untyped, scene, pattern] = Array.from(
      container.querySelectorAll<HTMLElement>("[data-stickerbook-background]")
    )

    // the pattern is drawn at its size relative to the output: 100 × 400/800
    await waitFor(() => expect(pattern.style.backgroundSize).toBe("50px auto"))
    expect(pattern.style.backgroundRepeat).toBe("repeat")
    for (const cover of [untyped, scene]) {
      expect(cover.style.backgroundRepeat).toBe("")
      expect(cover.style.backgroundSize).toBe("")
    }
  })

  // an unquoted `url()` can't hold quotes, spaces or parentheses, so the
  // browser dropped the declaration (see cssUrl.test.ts for those cases;
  // happy-dom only parses some of them)
  it("sets a background image whose URL needs quoting", () => {
    const image = 'https://example.com/a"b.png'
    mockWidth(400)
    render(<Stickerbook backgrounds={[{ image, type: "pattern" }]} />)

    const background = document.querySelector<HTMLElement>(
      "[data-stickerbook-background]"
    )!
    expect(background.style.backgroundImage).not.toBe("")
  })

  it("sizes the board to its container, keeping the output ratio", () => {
    mockWidth(400)

    const { container } = render(
      <Stickerbook outputWidth={500} outputHeight={250} />
    )
    const board = container.querySelector<HTMLElement>(
      "[data-stickerbook-container]"
    )!

    expect(board.style.width).toBe("400px")
    expect(board.style.height).toBe("200px")
  })

  it("renders children once it has been measured", () => {
    mockWidth(400)

    render(
      <Stickerbook>
        <p>child</p>
      </Stickerbook>
    )

    expect(screen.getByText("child")).toBeTruthy()
  })

  it("waits to render children while it has no width", () => {
    mockWidth(0)

    render(
      <Stickerbook>
        <p>child</p>
      </Stickerbook>
    )

    expect(screen.queryByText("child")).toBeNull()
  })
})

describe("Sticker", () => {
  const imageTransform = (container: Element, id: string) =>
    container
      .querySelector(`[data-testid="${id}"] [data-sticker-img]`)
      ?.getAttribute("style")

  it("uses one unit for defaultScale, initialScale and onScale", async () => {
    // a wide image, so scaling by the shorter side matters
    mockImageLoad(() => [300, 100])
    mockWidth(400)
    mockCanvas2D()
    const onScale = vi.fn()

    const { container } = render(
      <Stickerbook>
        <Sticker
          id="a"
          image="a.png"
          order={0}
          data-testid="a"
          defaultScale={0.2}
        />
        <Sticker
          id="b"
          image="b.png"
          order={1}
          data-testid="b"
          initialScale={0.2}
          onScale={onScale}
        />
      </Stickerbook>
    )
    await waitFor(() => expect(onScale).toHaveBeenCalled(), { timeout: 1000 })

    expect(imageTransform(container, "a")).toBe(imageTransform(container, "b"))
    // half the shorter side (100px × 0.5 × image scale) over the board width
    expect(imageTransform(container, "b")).toContain("scale(1.6)")
    expect(onScale.mock.lastCall![0]).toBeCloseTo(0.2, 10)
  })

  it("reports the default scale for a sticker given none", async () => {
    mockImageLoad(() => [300, 100])
    mockWidth(400)
    mockCanvas2D()
    const onScale = vi.fn()

    render(
      <Stickerbook>
        <Sticker id="a" image="a.png" order={0} onScale={onScale} />
      </Stickerbook>
    )
    await waitFor(() => expect(onScale).toHaveBeenCalled(), { timeout: 1000 })

    expect(onScale.mock.lastCall![0]).toBeCloseTo(DEFAULT_STICKER_SCALE, 10)
  })

  // a slow image used to report position 0,0, rotation 0 and a meaningless
  // scale, which overwrote the saved values before the sticker had loaded
  it("doesn't report anything before its image loads", () => {
    vi.useFakeTimers()
    mockImageLoad()
    mockWidth(400)
    const onPosition = vi.fn()
    const onScale = vi.fn()
    const onRotate = vi.fn()

    try {
      render(
        <Stickerbook>
          <Sticker
            id="a"
            image="pending.png"
            order={0}
            initialPosition={{ x: 0.25, y: 0.75 }}
            initialScale={0.2}
            initialRotation={1}
            onPosition={onPosition}
            onScale={onScale}
            onRotate={onRotate}
          />
        </Stickerbook>
      )
      vi.advanceTimersByTime(2000)

      expect(onPosition).not.toHaveBeenCalled()
      expect(onScale).not.toHaveBeenCalled()
      expect(onRotate).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  // positions are saved by consumers, often as JSON: a `Vec2` instance
  // serialises to `{}`, which silently lost the position on reload
  it.each([
    { label: "a plain object", initialPosition: { x: 0.25, y: 0.75 } },
    { label: "a Vec2", initialPosition: new Vec2(0.25, 0.75) },
    {
      label: "an [x, y] array",
      initialPosition: [0.25, 0.75] as [number, number],
    },
  ])(
    "starts at $label initialPosition and reports a plain position",
    async ({ initialPosition }) => {
      mockImageLoad()
      mockWidth(400)
      mockCanvas2D()
      const onPosition = vi.fn()

      render(
        <Stickerbook>
          <Sticker
            id="a"
            image="a.png"
            order={0}
            initialPosition={initialPosition}
            onPosition={onPosition}
          />
        </Stickerbook>
      )
      await waitFor(() => expect(onPosition).toHaveBeenCalled())

      const [position, id] = onPosition.mock.lastCall!
      expect(id).toBe("a")
      expect(position).toStrictEqual({ x: 0.25, y: 0.75 })
      expect(JSON.parse(JSON.stringify(position))).toEqual({ x: 0.25, y: 0.75 })
    }
  )

  // deleting a sticker right after moving it used to report the position of
  // a sticker that no longer existed, which crashed `patchSticker`
  it("doesn't report its position after it is removed", () => {
    vi.useFakeTimers()
    mockWidth(400)
    const onPosition = vi.fn()

    try {
      const { unmount } = render(
        <Stickerbook>
          <Sticker id="a" image="a.png" order={0} onPosition={onPosition} />
        </Stickerbook>
      )

      unmount()
      vi.runAllTimers()

      expect(onPosition).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it("doesn't put its saved position, rotation or scale on the DOM", async () => {
    mockImageLoad()
    mockWidth(400)
    mockCanvas2D()

    render(
      <Stickerbook>
        <Sticker
          id="a"
          image="a.png"
          order={0}
          position={{ x: 0.25, y: 0.75 }}
          rotation={1}
          scale={0.2}
          data-testid="sticker"
        />
      </Stickerbook>
    )
    const sticker = await waitFor(() => screen.getByTestId("sticker"))

    for (const name of ["position", "rotation", "scale"])
      expect(sticker.hasAttribute(name)).toBe(false)
    // other attributes still pass through
    expect(sticker.getAttribute("data-testid")).toBe("sticker")
  })

  it("reports an image that fails to load and renders nothing", async () => {
    mockImageLoad()
    mockWidth(400)
    const onError = vi.fn()

    const { container } = render(
      <Stickerbook>
        <Sticker id="a" image="broken.png" order={0} onError={onError} />
      </Stickerbook>
    )

    await waitFor(() => expect(onError).toHaveBeenCalledOnce())
    const [error, id] = onError.mock.lastCall!
    expect(error).toBeInstanceOf(Error)
    expect(error.message).toMatch(/broken\.png/)
    expect(id).toBe("a")
    expect(container.querySelector("[data-sticker-container]")).toBeNull()
  })

  it("logs a failed image when there's no onError", async () => {
    mockImageLoad()
    mockWidth(400)
    const log = vi.spyOn(console, "error").mockImplementation(() => {})

    render(
      <Stickerbook>
        <Sticker id="a" image="broken.png" order={0} />
      </Stickerbook>
    )

    await waitFor(() => expect(log).toHaveBeenCalledOnce())
    expect(String(log.mock.lastCall![0])).toMatch(/"a".*broken\.png/)
  })

  it("ignores the previous image if it loads after the image changes", async () => {
    mockImageLoad((src) => (src.includes("slow") ? [100, 100] : [300, 150]))
    mockWidth(400)
    mockCanvas2D()

    const { container, rerender } = render(
      <Stickerbook>
        <Sticker id="a" image="slow-old.png" order={0} />
      </Stickerbook>
    )
    rerender(
      <Stickerbook>
        <Sticker id="a" image="new.png" order={0} />
      </Stickerbook>
    )

    const box = await waitFor(() => {
      const el = container.querySelector<HTMLElement>(
        "[data-sticker-container]"
      )
      if (!el) throw Error("not loaded yet")
      return el
    })
    expect(box.style.width).toBe("300px")
    // give the old image time to finish
    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(box.style.width).toBe("300px")
  })

  it("doesn't create canvases when it rerenders", async () => {
    mockImageLoad()
    mockWidth(400)
    mockCanvas2D()

    const sticker = (order: number) => (
      <Stickerbook>
        <Sticker id="a" image="a.png" order={order} />
      </Stickerbook>
    )
    const { container, rerender } = render(sticker(0))
    await waitFor(() => {
      if (!container.querySelector("[data-sticker-container]"))
        throw Error("not loaded yet")
    })

    const createElement = vi.spyOn(document, "createElement")
    for (let order = 1; order <= 5; order++) rerender(sticker(order))

    expect(
      createElement.mock.calls.filter(([tag]) => tag === "canvas")
    ).toHaveLength(0)
  })

  describe("pressing a transparent area", () => {
    /**
     * Three stickers stacked bottom to top; `clear` ones are transparent.
     * happy-dom has no layout, so `elementsFromPoint` is stubbed to report
     * them topmost first, under some other element.
     */
    async function renderStack(clear: string[]) {
      mockImageLoad()
      mockWidth(400)
      mockCanvas2D()
      const onReorder = vi.fn()
      const ids = ["bottom", "middle", "top"]

      const { container } = render(
        <Stickerbook>
          {ids.map((id, order) => (
            <Sticker
              key={id}
              id={id}
              image={clear.includes(id) ? `clear-${id}.png` : `${id}.png`}
              order={order}
              onReorder={onReorder}
              data-id={id}
            />
          ))}
        </Stickerbook>
      )
      const sticker = (id: string) =>
        container.querySelector<HTMLElement>(`[data-id="${id}"]`)!
      const image = (id: string) =>
        sticker(id).querySelector<HTMLElement>("[data-sticker-img]")!
      await waitFor(() => {
        if (!ids.every((id) => sticker(id))) throw Error("not loaded yet")
      })

      vi.spyOn(document, "elementsFromPoint").mockReturnValue([
        image("top"),
        sticker("top"),
        image("middle"),
        image("bottom"),
        container,
      ])

      return { onReorder, sticker, image }
    }

    it("passes the press to the next sticker down, and only that one", async () => {
      const { onReorder, sticker, image } = await renderStack(["top"])

      fireEvent.pointerDown(image("top"))

      expect(onReorder).toHaveBeenCalledOnce()
      expect(onReorder).toHaveBeenCalledWith("up", true, "middle")
      expect(document.activeElement).toBe(sticker("middle"))
    })

    it("keeps passing it down through stickers that are transparent there too", async () => {
      const { onReorder, sticker, image } = await renderStack(["top", "middle"])

      fireEvent.pointerDown(image("top"))

      expect(onReorder).toHaveBeenCalledOnce()
      expect(onReorder).toHaveBeenCalledWith("up", true, "bottom")
      expect(document.activeElement).toBe(sticker("bottom"))
    })

    it("does nothing when there's no sticker below", async () => {
      const { onReorder, image } = await renderStack([
        "top",
        "middle",
        "bottom",
      ])

      fireEvent.pointerDown(image("top"))

      expect(onReorder).not.toHaveBeenCalled()
    })
  })

  describe("controls", () => {
    async function renderSticker(props: Partial<StickerProps> = {}) {
      mockImageLoad()
      mockWidth(400)
      mockCanvas2D()
      const onReorder = vi.fn()
      const { container } = render(
        <Stickerbook>
          <Sticker
            id="a"
            image="a.png"
            order={0}
            onReorder={onReorder}
            data-testid="a"
            {...props}
          />
        </Stickerbook>
      )
      const sticker = () =>
        container.querySelector<HTMLElement>('[data-testid="a"]')!
      await waitFor(() => {
        if (!sticker()) throw Error("not loaded yet")
      })
      const image = () =>
        sticker().querySelector<HTMLElement>("[data-sticker-img]")!
      const pin = () =>
        sticker().querySelector<HTMLElement>("[data-sticker-control-pin]")
      // what the user can see change
      const looks = () => ({
        left: sticker().style.left,
        top: sticker().style.top,
        transform: image().style.transform,
      })
      return { onReorder, sticker, image, pin, looks }
    }

    const press = (element: HTMLElement, key: string) =>
      fireEvent.keyDown(element, { key, cancelable: true })

    // pointer moves, then release, as a drag on the element would do
    function drag(element: HTMLElement, sticker: HTMLElement) {
      fireEvent.pointerDown(element, { clientX: 10, clientY: 10 })
      fireEvent.pointerMove(sticker, { clientX: 60, clientY: 40 })
      fireEvent.pointerUp(sticker)
    }

    it("allows everything by default", async () => {
      const { sticker, image, pin, looks } = await renderSticker()
      const before = looks()

      drag(image(), sticker())
      expect(looks().left).not.toBe(before.left)

      for (const key of ["+", "."]) {
        const was = looks().transform
        press(sticker(), key)
        expect(looks().transform).not.toBe(was)
      }
      expect(pin()).not.toBeNull()
    })

    it("position: false stops dragging and the movement keys", async () => {
      const { sticker, image, looks, onReorder } = await renderSticker({
        controls: { position: false },
      })
      const before = looks()

      drag(image(), sticker())
      // still selected and brought forward, just not moved
      expect(document.activeElement).toBe(sticker())
      expect(onReorder).toHaveBeenCalledWith("up", true, "a")

      for (const key of ["ArrowRight", "ArrowDown", "w", "a", "s", "d", "c"])
        press(sticker(), key)
      expect(looks()).toEqual(before)
    })

    it("position: false leaves the arrow keys to scroll the page", async () => {
      const { sticker } = await renderSticker({
        controls: { position: false },
      })
      expect(press(sticker(), "ArrowDown")).toBe(true) // not prevented
    })

    it("rotate: false stops rotating, by keys and by the handle", async () => {
      const { sticker, pin, looks } = await renderSticker({
        controls: { rotate: false },
      })

      press(sticker(), ".")
      press(sticker(), ",")
      expect(looks().transform).toMatch(/rotate\(0rad\)/)

      // the handle still scales
      const before = looks().transform
      drag(pin()!, sticker())
      expect(looks().transform).not.toBe(before)
      expect(looks().transform).toMatch(/rotate\(0rad\)/)
    })

    it("scale: false stops scaling, by keys and by the handle", async () => {
      const { sticker, pin, looks } = await renderSticker({
        controls: { scale: false },
      })
      const scaleOf = () => looks().transform.match(/scale\(([^)]+)\)/)![1]
      const before = scaleOf()

      press(sticker(), "+")
      press(sticker(), "-")
      expect(scaleOf()).toBe(before)

      // the handle still rotates
      drag(pin()!, sticker())
      expect(scaleOf()).toBe(before)
      expect(looks().transform).not.toMatch(/rotate\(0rad\)/)
    })

    it("hides the handle when it can neither rotate nor scale", async () => {
      const { pin } = await renderSticker({
        controls: { rotate: false, scale: false },
      })
      expect(pin()).toBeNull()
    })

    it("keeps reordering on a fully locked sticker", async () => {
      const { sticker, onReorder } = await renderSticker({
        controls: { position: false, rotate: false, scale: false },
      })
      press(sticker(), "[")
      expect(onReorder).toHaveBeenCalledWith("up", false, "a")
    })

    it("still honours the deprecated disableRotation", async () => {
      const { sticker, looks } = await renderSticker({ disableRotation: true })
      press(sticker(), ".")
      expect(looks().transform).toMatch(/rotate\(0rad\)/)
    })
  })

  it("must be used inside a Stickerbook", () => {
    // preact logs the error before rethrowing it
    vi.spyOn(console, "error").mockImplementation(() => {})

    expect(() => render(<Sticker id="a" image="a.png" order={0} />)).toThrow(
      /within a Stickerbook/
    )
  })
})

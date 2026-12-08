import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/preact"

import { Vec2 } from "wtc-math"

import { Stickerbook } from "./stickerbook"
import { Sticker } from "./sticker"

/**
 * happy-dom doesn't load images, so this stands in for `Image`: a URL
 * containing `broken` fails, one containing `slow` loads after 20ms, and
 * anything else loads on the next tick, at the size `sizeOf` gives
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
      set src(src: string) {
        ;[this.width, this.height] = sizeOf(src)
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

/** happy-dom has no 2D canvas; the sticker only draws to it for hit tests */
function mockCanvas2D() {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage: vi.fn(),
  } as never)
}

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
          position={new Vec2(0.25, 0.75)}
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

  it("must be used inside a Stickerbook", () => {
    // preact logs the error before rethrowing it
    vi.spyOn(console, "error").mockImplementation(() => {})

    expect(() => render(<Sticker id="a" image="a.png" order={0} />)).toThrow(
      /within a Stickerbook/
    )
  })
})

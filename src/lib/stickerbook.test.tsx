import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/preact"

import { Stickerbook } from "./stickerbook"
import { Sticker } from "./sticker"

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

  it("must be used inside a Stickerbook", () => {
    // preact logs the error before rethrowing it
    vi.spyOn(console, "error").mockImplementation(() => {})

    expect(() => render(<Sticker id="a" image="a.png" order={0} />)).toThrow(
      /within a Stickerbook/
    )
  })
})

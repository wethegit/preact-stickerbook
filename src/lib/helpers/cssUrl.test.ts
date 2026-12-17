import { describe, expect, it } from "vitest"

import { cssUrl } from "./cssUrl"

describe("cssUrl", () => {
  it.each([
    ["/a.png", 'url("/a.png")'],
    // Vite's inlined SVGs: single quotes and spaces stay as they are
    [
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E",
      `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E")`,
    ],
    ["/my background (1).png", 'url("/my background (1).png")'],
    // characters that would end or break the string are escaped
    ['/a"b.png', 'url("/a\\"b.png")'],
    ["/a\\b.png", 'url("/a\\\\b.png")'],
    ["/a\nb.png", 'url("/a\\a b.png")'],
  ])("quotes %j", (url, expected) => {
    expect(cssUrl(url)).toBe(expected)
  })
})

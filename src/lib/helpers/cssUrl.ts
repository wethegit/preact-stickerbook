/**
 * Wraps a URL in a quoted CSS `url()`. Unquoted, a URL with quotes, spaces or
 * parentheses (such as an inlined SVG data URL) is invalid CSS and the
 * browser drops the whole declaration.
 */
export const cssUrl = (url: string) =>
  `url("${url.replace(/["\\\n]/g, (c) => (c === "\n" ? "\\a " : `\\${c}`))}")`

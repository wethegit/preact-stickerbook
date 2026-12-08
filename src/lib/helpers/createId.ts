let fallbackCounter = 0

/**
 * Returns a unique id for a new sticker.
 *
 * `crypto.randomUUID` is only available in secure contexts (https and
 * localhost), so fall back to a timestamp + counter + random suffix when the
 * page is served over plain http, e.g. a dev server opened on a phone via LAN IP.
 */
export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto)
    return crypto.randomUUID()

  fallbackCounter += 1

  return [
    Date.now().toString(36),
    fallbackCounter.toString(36),
    Math.random().toString(36).slice(2, 10),
  ].join("-")
}

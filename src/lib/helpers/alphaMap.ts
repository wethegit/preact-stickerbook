/**
 * A low-resolution copy of an image's alpha channel, used to tell whether a
 * pointer landed on a transparent part of a sticker.
 */
export interface AlphaMap {
  /** One byte of alpha per pixel, row by row */
  alpha: Uint8Array
  width: number
  height: number
  /** The size of the image the map was made from */
  imageWidth: number
  imageHeight: number
}

/**
 * Hit-testing doesn't need full resolution: at most this many pixels on the
 * longest side keeps a map at 64 KB, where a full-size copy of a 2000×2000
 * sticker would take 16 MB.
 */
export const ALPHA_MAP_MAX_SIZE = 256

/**
 * Reads `image`'s alpha channel once, scaled down to fit `maxSize`. Returns
 * `null` if it can't be read (e.g. a cross-origin image without CORS
 * headers), in which case treat the whole image as opaque.
 */
export function createAlphaMap(
  image: CanvasImageSource & { width: number; height: number },
  maxSize = ALPHA_MAP_MAX_SIZE
): AlphaMap | null {
  const { width: imageWidth, height: imageHeight } = image
  if (!imageWidth || !imageHeight) return null

  const ratio = Math.min(1, maxSize / Math.max(imageWidth, imageHeight))
  const width = Math.max(1, Math.round(imageWidth * ratio))
  const height = Math.max(1, Math.round(imageHeight * ratio))

  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) return null

  let rgba: Uint8ClampedArray
  try {
    ctx.drawImage(image, 0, 0, width, height)
    rgba = ctx.getImageData(0, 0, width, height).data
  } catch {
    return null
  }

  const alpha = new Uint8Array(width * height)
  for (let i = 0; i < alpha.length; i++) alpha[i] = rgba[i * 4 + 3]

  return { alpha, width, height, imageWidth, imageHeight }
}

/**
 * The alpha (0–255) at `x`, `y` in the original image's pixels. Points
 * outside the image are transparent; a missing map is opaque everywhere.
 */
export function alphaAt(map: AlphaMap | null, x: number, y: number) {
  if (!map) return 255

  const col = Math.floor((x / map.imageWidth) * map.width)
  const row = Math.floor((y / map.imageHeight) * map.height)
  if (col < 0 || row < 0 || col >= map.width || row >= map.height) return 0

  return map.alpha[row * map.width + col]
}

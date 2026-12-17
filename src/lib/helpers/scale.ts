/**
 * A sticker's `scale` is measured against the stickerbook, not the image, so
 * it means the same thing on any screen, in an export at any size and for
 * images of any resolution: it's **half the sticker's shorter side as a
 * fraction of the stickerbook's width**. At `0.1` the shorter side spans 20%
 * of the width.
 *
 * `scale`, `initialScale`, `defaultScale` and the value `onScale` reports all
 * use this unit.
 */
export const DEFAULT_STICKER_SCALE = 0.1

/**
 * Converts a sticker `scale` to the multiplier for the image's own pixels when
 * drawn on a stickerbook (or export) `boardWidth` pixels wide.
 */
export const toImageScale = (
  scale: number,
  boardWidth: number,
  imageWidth: number,
  imageHeight: number
) => (scale * boardWidth) / (Math.min(imageWidth, imageHeight) * 0.5)

/**
 * The inverse of {@link toImageScale}: the sticker `scale` for an image drawn
 * at `imageScale` × its own pixels on a stickerbook `boardWidth` pixels wide.
 */
export const toStickerScale = (
  imageScale: number,
  boardWidth: number,
  imageWidth: number,
  imageHeight: number
) => (imageScale * Math.min(imageWidth, imageHeight) * 0.5) / boardWidth

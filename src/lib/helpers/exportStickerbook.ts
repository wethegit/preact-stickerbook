import type {
  BackgroundItem,
  ExportFormat,
  ExportMimeType,
  ForegroundItem,
  Frame,
  StickerItem,
} from "../types"

import { coverCanvas } from "./coverCanvas"
import { loadUrlAsImage } from "./loadUrlAsImage"
import { renderSticker } from "./renderSticker"
import { EXPORT_FORMATS, EXPORT_MIME_TYPES } from "./consts"

export interface ExportStickerbookOptions<T extends ExportFormat> {
  /**
   * A canvas element to draw to. If not provided, a new canvas will be created.
   */
  canvas?: HTMLCanvasElement
  backgrounds?: BackgroundItem[]
  frames?: Frame[]
  stickers?: StickerItem[]
  foregrounds?: ForegroundItem[]
  /**
   * The width of the output image.
   */
  outputWidth: number
  /**
   * The height of the output image.
   */
  outputHeight: number
  /**
   * The `outputWidth` of the `Stickerbook` you're exporting. Stickers are
   * placed relative to the board whatever the export size, but `pattern`
   * backgrounds tile at their image's own size in board pixels, so this is
   * what keeps them the same size relative to the board when you export
   * larger or smaller than the board was designed at.
   * @default outputWidth
   */
  boardWidth?: number
  /**
   * **`image`** will generate a url using `window.URL.createObjectURL`
   * **`canvas`** will just return the provided `canvas` or a new one
   * **`blob`** will return a `Blob` using `HTMLCanvasElement.toBlob()`
   */
  format: T
  /**
   * The image type for `image` and `blob` exports. If the browser can't
   * encode it (Safari can't encode WebP, for example), the export rejects
   * rather than silently returning a PNG.
   * @default "image/png"
   */
  mimeType?: ExportMimeType
  /**
   * Quality from `0` to `1` for `image/jpeg` and `image/webp`. Ignored for
   * PNG. Without it, the browser uses its own default (about `0.92` in most).
   */
  quality?: number
  /**
   * A CSS colour to fill the canvas with before drawing, behind the
   * backgrounds. JPEG has no transparency, so JPEG exports default to white;
   * other exports stay transparent wherever nothing is drawn.
   * @default "#fff" for `image/jpeg`, otherwise none
   */
  backgroundColor?: string
}

// prettier-ignore
export type ExportReturn<K extends ExportFormat> =
  K extends "canvas" ? HTMLCanvasElement :
  K extends "blob" ? Blob :
  K extends "image" ? string :
  never

/**
 * Returns a representation of the stickerbook in the chosen `format`.
 */
export async function exportStickerbook<T extends ExportFormat>({
  canvas,
  backgrounds,
  frames,
  stickers,
  foregrounds,
  outputWidth,
  outputHeight,
  boardWidth = outputWidth,
  format,
  mimeType = "image/png",
  quality,
  backgroundColor = mimeType === "image/jpeg" ? "#fff" : undefined,
}: ExportStickerbookOptions<T>): Promise<ExportReturn<T>> {
  if (!(outputWidth > 0) || !(outputHeight > 0))
    throw Error("'outputWidth' and 'outputHeight' need to be bigger than 0")

  if (!(boardWidth > 0)) throw Error("'boardWidth' needs to be bigger than 0")

  if (!EXPORT_FORMATS.includes(format))
    throw Error(
      `Invalid 'format'. 'format' must be one of: ${EXPORT_FORMATS.join(",")}`
    )

  if (!EXPORT_MIME_TYPES.includes(mimeType))
    throw Error(
      `Invalid 'mimeType'. 'mimeType' must be one of: ${EXPORT_MIME_TYPES.join(",")}`
    )

  if (quality !== undefined && !(quality >= 0 && quality <= 1))
    throw Error("'quality' needs to be between 0 and 1")

  // output canvas
  const outputCanvas = canvas || document.createElement("canvas")
  const outputCtx = outputCanvas.getContext("2d")!

  outputCanvas.width = outputWidth
  outputCanvas.height = outputHeight

  if (backgroundColor) {
    outputCtx.fillStyle = backgroundColor
    outputCtx.fillRect(0, 0, outputWidth, outputHeight)
  }

  // draw backgrounds
  if (backgrounds && backgrounds.length) {
    for (const background of backgrounds) {
      if (!background.image) continue

      await coverCanvas({
        ctx: outputCtx,
        img: background.image,
        width: outputWidth,
        height: outputHeight,
        type: background.type,
        patternScale: outputWidth / boardWidth,
      })
    }
  }

  // draw frame
  if (frames && frames.length) {
    for (const frame of frames) {
      if (!frame.image) continue

      await coverCanvas({
        ctx: outputCtx,
        img: frame.image,
        width: outputWidth,
        height: outputHeight,
      })
    }
  }

  if (stickers && stickers.length > 0) {
    // sort by order
    const sortedStickers = [...stickers].sort((a, b) => a.order - b.order)

    // load all images to Image elements
    const loadedStickers = await Promise.all(
      sortedStickers.map(({ image }) => loadUrlAsImage(image))
    )

    for (let i = 0; i < loadedStickers.length; i++) {
      const sticker = sortedStickers[i]

      // Render the sticker as a stamp
      const stamp = renderSticker(sticker, loadedStickers[i], [
        outputWidth,
        outputHeight,
      ])

      // final draw
      // at the output size: for very large outputs the stamp's drawing
      // buffer may be smaller than the output
      outputCtx.drawImage(stamp, 0, 0, outputWidth, outputHeight)
    }
  }
  // draw foregrounds
  if (foregrounds && foregrounds.length) {
    for (const foreground of foregrounds) {
      if (!foreground.image) continue

      await coverCanvas({
        ctx: outputCtx,
        img: foreground.image,
        width: outputWidth,
        height: outputHeight,
      })
    }
  }

  // download
  if (format === "canvas") return outputCanvas as ExportReturn<T>

  // toBlob reports failure (e.g. a canvas too large to encode) by passing
  // null, and throws synchronously for a tainted canvas
  const blob = await new Promise<Blob>((resolve, reject) => {
    outputCanvas.toBlob(
      (blob) => {
        if (!blob) reject(Error("Failed to create a blob from the canvas"))
        // browsers fall back to PNG for types they can't encode
        else if (blob.type !== mimeType)
          reject(
            Error(
              `This browser can't export ${mimeType} (it produced ${blob.type || "an unknown type"})`
            )
          )
        else resolve(blob)
      },
      mimeType,
      quality
    )
  })

  if (format === "blob") return blob as ExportReturn<T>

  return window.URL.createObjectURL(blob) as ExportReturn<T>
}

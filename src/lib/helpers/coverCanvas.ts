import type { OverlayType } from "../types"
import { loadUrlAsImage } from "./loadUrlAsImage"

interface CoverCanvasOptions {
  ctx: CanvasRenderingContext2D
  img: string | HTMLImageElement
  width: number
  height: number
  offsetX?: number
  offsetY?: number
  type?: OverlayType
  /**
   * For patterns: how much to scale each tile from the image's own size, so
   * that tiles keep their size relative to the board in larger exports.
   */
  patternScale?: number
}

export async function coverCanvas({
  ctx,
  img,
  width,
  height,
  offsetX = 0.5,
  offsetY = 0.5,
  type = "scene",
  patternScale = 1,
}: CoverCanvasOptions): Promise<void> {
  if (!ctx || !(ctx instanceof CanvasRenderingContext2D))
    throw Error("`ctx` is required and must be a valid canvas context")
  if (!img) throw Error("`img` is required")

  const loadedImage = typeof img === "string" ? await loadUrlAsImage(img) : img

  const imageWidth =
    loadedImage.width || loadedImage.naturalWidth || loadedImage.offsetWidth
  const imageHeight =
    loadedImage.height || loadedImage.naturalHeight || loadedImage.offsetHeight

  const imageRatio = imageWidth / imageHeight
  const outputRatio = width / height

  let outputWidth = width
  let outputHeight = height

  // first we our image/source onto a canvas resized
  // to the output size we want and with the correct ratio
  const resizedCanvas = document.createElement("canvas")
  const resizedCanvasCtx = resizedCanvas.getContext("2d")!

  if (type === "scene") {
    if (imageRatio > outputRatio) outputWidth = outputHeight * imageRatio
    else if (imageRatio < outputRatio)
      outputHeight = outputWidth * (imageHeight / imageWidth)
  } else {
    // tiles are the image's own size in board pixels, as in the preview
    // (see `backgroundStyles` in stickerbook.tsx), scaled to the export
    outputWidth = Math.max(1, Math.round(imageWidth * patternScale))
    outputHeight = Math.max(1, Math.round(imageHeight * patternScale))
  }

  resizedCanvas.width = outputWidth
  resizedCanvas.height = outputHeight
  resizedCanvasCtx.drawImage(loadedImage, 0, 0, outputWidth, outputHeight)

  if (type === "scene") {
    // now we draw the scaled canvas onto the original context passed
    ctx.drawImage(
      resizedCanvas,
      (outputWidth - width) * offsetX,
      (outputHeight - height) * offsetY,
      width,
      height,
      0,
      0,
      width,
      height
    )
  } else {
    // create a pattern
    const pattern = ctx.createPattern(resizedCanvas, "repeat")!

    // fill canvas
    ctx.fillStyle = pattern
    ctx.fillRect(0, 0, width, height)
  }
}

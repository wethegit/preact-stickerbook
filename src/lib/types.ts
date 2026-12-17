import type { ComponentChildren } from "preact"
import type { Vec2Like } from "wtc-math"

import type {
  EXPORT_FORMATS,
  EXPORT_MIME_TYPES,
  ORDER_DIRECTIONS,
  OVERLAY_TYPES,
} from "./helpers/consts"
import type { Dispatch, StateUpdater } from "preact/hooks"

export interface StickerItem {
  /**
   * This is require to avoid rendering and reordering issues.
   */
  id: string
  /**
   * Path to a image, can be a `base64` string or a `blob` url.
   */
  image: string
  /**
   * The order of the element on the DOM, think `z-index`.
   */
  order: number
  /**
   * Where the sticker's centre sits, in unit values: `0` to `1` across the
   * stickerbook's width and height, so `{ x: 0.5, y: 0.5 }` is the centre.
   *
   * Accepts any `Vec2Like` from wtc-math: a `Vec2`, an `{ x, y }` object or an
   * `[x, y]` array. Positions reported by `onPosition` are plain `{ x, y }`
   * objects, so they survive `JSON.stringify` and `structuredClone`.
   */
  position?: Vec2Like
  rotation?: number
  /**
   * The sticker's size, measured against the stickerbook so it's the same on
   * any screen and in exports of any size: half the sticker's shorter side as
   * a fraction of the stickerbook's width. At `0.1` the shorter side spans 20%
   * of the width.
   */
  scale?: number
  /**
   * Which changes the user can make to the sticker. Each is allowed unless
   * set to `false`; leave one out to allow it. Saved with the sticker, so a
   * locked sticker stays locked when it's loaded again.
   */
  controls?: StickerControls
  /**
   * If `true`, the user can't rotate the sticker.
   * @deprecated Use `controls: { rotate: false }`. Removed in the next major.
   */
  disableRotation?: boolean
  alt?: string
}

/**
 * What the user can change about a sticker, by pointer and keyboard. All
 * default to `true`. With all three `false` the sticker is locked in place,
 * but can still be focused, reordered and deleted.
 */
export interface StickerControls {
  /**
   * Dragging the sticker, the arrow keys and the align and centre keys
   * (<kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>, <kbd>C</kbd>, <kbd>V</kbd>).
   */
  position?: boolean
  /**
   * Rotating with the corner handle and the <kbd>,</kbd> / <kbd>.</kbd> keys.
   */
  rotate?: boolean
  /**
   * Scaling with the corner handle and the <kbd>+</kbd> / <kbd>-</kbd> keys.
   */
  scale?: boolean
}

export interface Overlay {
  /**
   * Path to an image, can also be a `base64` string or `blob` url.
   */
  image: string
  alt?: string
}

export type OverlayType = (typeof OVERLAY_TYPES)[number]

export interface BackgroundDimensions {
  width: number
  height: number
}

export interface BackgroundDetailsReducer {
  index: number
  dimensions: BackgroundDimensions
}

export interface BackgroundItem extends Overlay {
  /**
   * The types of overlays that can be used in the Stickerbook
   * `scene` - a full-size image that covers the entire Stickerbook. Behaves like `background-size: cover`
   * `pattern` - a repeating image that covers the entire Stickerbook.
   * @default "scene"
   */
  type?: OverlayType
}

export type ForegroundItem = Overlay

export type Frame = Overlay

export interface StickerbookProps {
  backgrounds?: BackgroundItem[]
  /**
   * `foregrounds` will appear on top of all `Sticker`s.
   */
  foregrounds?: ForegroundItem[]
  /**
   * The `frame` will appear on top of all the `background`s but behind all the `Sticker`s. Useful for borders.
   */
  frames?: Frame[]
  /**
   * The height of your artboard.
   */
  outputHeight?: number
  /**
   * The width of your artboard.
   */
  outputWidth?: number
  children?: ComponentChildren
  className?: string
}

export interface StickerbookDimensions {
  width: number
  height: number
  percentageShift: number
  rendered: boolean
}

export interface StickerbookContextProps {
  parentRef: HTMLDivElement | null
  mainRef: HTMLDivElement | null
  dimensions: StickerbookDimensions
}

/**
 * What `exportStickerbook` returns: an object URL (`image`), a `Blob`
 * (`blob`) or the canvas itself (`canvas`).
 */
export type ExportFormat = (typeof EXPORT_FORMATS)[number]

/**
 * The image type of an `image` or `blob` export.
 */
export type ExportMimeType = (typeof EXPORT_MIME_TYPES)[number]

export type Timeout = ReturnType<typeof setTimeout>

export type OrderDirection = (typeof ORDER_DIRECTIONS)[number]

export type OnDeleteHandler = (id: string) => void

export type OnReorderHandler = (
  direction: OrderDirection,
  /**
   * If `true` the `Sticker` will be brought to the front or back of the stack, depending on the `direction`.
   */
  multiple: boolean,
  id: string
) => void

/**
 * Receives the sticker's position in unit values (see
 * {@link StickerItem.position}) as a plain `{ x, y }` object, which can be
 * saved as JSON as-is. For wtc-math methods, use
 * `new Vec2().resetToVector(position)`.
 */
export type OnPositionHandler = (
  position: { x: number; y: number },
  id: string
) => void

/**
 * Receives the sticker's scale, in the unit described on
 * {@link StickerItem.scale}.
 */
export type OnScaleHandler = (scale: number, id: string) => void

export type OnRotateHandler = (rotation: number, id: string) => void

export type OnErrorHandler = (error: Error, id: string) => void

export type OnAddStickerHandler = (newSticker: {
  image: string
  alt?: string
}) => void

export interface StickerProps extends StickerItem {
  /**
   * Initial **scale** of the sticker when it's first mounted, in the unit
   * described on {@link StickerItem.scale}. Falls back to `defaultScale`.
   */
  initialScale?: number
  /**
   * Initial **rotation** value of the sticker when it's first mounted.
   * The value needs to be a [valid css](https://developer.mozilla.org/en-US/docs/Web/CSS/angle) `<angle>` in **radians** but without the unit notation.
   */
  initialRotation?: number
  /**
   * Initial **position** value of the sticker when it's first mounted.
   * Unit values, see {@link StickerItem.position}. Defaults to the centre of
   * the stickerbook.
   */
  initialPosition?: Vec2Like
  /**
   * The scale used when no `initialScale` is given, in the same unit.
   * @default DEFAULT_STICKER_SCALE (0.1)
   */
  defaultScale?: number
  /**
   * A callback function to be called when the _delete_ control button is clicked.
   * It's importante to note that if no function is provided, the _delete_ button **won't show**.
   */
  onDelete?: OnDeleteHandler
  /**
   * A callback function to be called when the `Sticker` _should_ change its _order_.
   * Leaving this empty won't reorder the stickers when they are focused.r function.
   */
  onReorder?: OnReorderHandler
  /**
   * A callback function to be called when the _position_ of the `Sticker` changed.
   */
  onPosition?: OnPositionHandler
  /**
   * A callback function to be called when the _scale_ of the `Sticker` changed.
   */
  onScale?: OnScaleHandler
  /**
   * A callback function to be called when the _rotation_ of the `Sticker` changed.
   */
  onRotate?: OnRotateHandler
  /**
   * Called when the sticker's `image` fails to load, e.g. a broken URL or an
   * image served without CORS headers (the image is loaded with
   * `crossOrigin="anonymous"` so it can be hit-tested and exported). The
   * sticker renders nothing. Without this the error is logged to the console.
   */
  onError?: OnErrorHandler
  className?: string
}

export interface UseStickerbookProps {
  initialStickers?: StickerItem[]
  initialBackgrounds?: BackgroundItem[]
  initialFrames?: Frame[]
  initialForegrounds?: ForegroundItem[]
}

export interface UseStickerbookReturn {
  stickers: StickerItem[]
  setStickers: Dispatch<StateUpdater<StickerItem[]>>
  backgrounds: BackgroundItem[]
  setBackgrounds: Dispatch<StateUpdater<BackgroundItem[]>>
  frames: Frame[]
  setFrames: Dispatch<StateUpdater<Frame[]>>
  foregrounds: ForegroundItem[]
  setForegrounds: Dispatch<StateUpdater<ForegroundItem[]>>

  onReorderSticker: OnReorderHandler
  onDeleteSticker: OnDeleteHandler
  onPositionSticker: OnPositionHandler
  onScaleSticker: OnScaleHandler
  onRotateSticker: OnRotateHandler
  onAddSticker: OnAddStickerHandler
}

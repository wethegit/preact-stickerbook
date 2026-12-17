import type { Vec2Like } from "wtc-math"
import type { StickerItem } from "../types"

export type PatchStickerOptions = {
  stickers: StickerItem[]
  id: string
} & (
  | {
      prop: "scale" | "rotation"
      value: number
    }
  | {
      prop: "position"
      value: Vec2Like
    }
)

const PATCHABLE_PROPS = ["position", "scale", "rotation"]

/**
 * Returns a copy of the provided `stickers` array with the updated ("patched")
 * sticker in place. Other stickers are returned as-is.
 *
 * If no sticker has the given `id` (e.g. it was deleted before a delayed
 * update arrived), the original array is returned unchanged.
 * @param {PatchStickerOptions}
 * @returns {StickerItem[]}
 */
export function patchSticker({
  stickers,
  prop,
  value,
  id,
}: PatchStickerOptions): StickerItem[] {
  if (!Array.isArray(stickers)) throw Error("`stickers` must be an array")

  if (!PATCHABLE_PROPS.includes(prop))
    throw Error(
      `Invalid 'prop'. 'prop' must be one of: ${PATCHABLE_PROPS.join(",")}`
    )

  if (!stickers.some((sticker) => sticker.id === id)) return stickers

  return stickers.map((sticker) =>
    sticker.id === id ? { ...sticker, [prop]: value } : sticker
  )
}

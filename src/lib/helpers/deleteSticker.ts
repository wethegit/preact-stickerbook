import type { StickerItem } from "../types"

export interface DeleteStickerOptions {
  stickers: StickerItem[]
  id: string
}

/**
 * Returns a copy of the provided `stickers` array without the selected sticker,
 * with the stickers above it moved down to close the gap.
 *
 * If no sticker has the given `id` (e.g. it was already deleted), the original
 * array is returned unchanged.
 * @param {DeleteStickerOptions}
 * @returns {StickerItem[]}
 */
export function deleteSticker({
  stickers,
  id,
}: DeleteStickerOptions): StickerItem[] {
  if (!Array.isArray(stickers)) throw Error("`stickers` must be an array")

  const deletedSticker = stickers.find((s) => s.id === id)
  if (!deletedSticker) return stickers

  return stickers
    .filter((s) => s !== deletedSticker)
    .map((s) =>
      s.order > deletedSticker.order ? { ...s, order: s.order - 1 } : s
    )
}

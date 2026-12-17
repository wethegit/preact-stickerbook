import type { StickerItem } from "../types"
import { createId } from "./createId"

export interface AddStickerOptions {
  stickers: StickerItem[]
  sticker: Omit<StickerItem, "id" | "order">
}

/**
 * Returns a copy of the provided `stickers` array with the new sticker on top,
 * given a unique **id** and the next **order**.
 * @param {AddStickerOptions}
 * @returns {StickerItem[]}
 */
export function addSticker({
  stickers = [],
  sticker,
}: AddStickerOptions): StickerItem[] {
  if (!sticker) throw Error("No `sticker` provided")

  return stickers.concat([
    { ...sticker, order: stickers.length, id: createId() },
  ])
}

import { useEffect } from "preact/hooks"
import {
  Sticker,
  Stickerbook,
  useStickerbook,
  type StickerItem,
} from "@wethegit/preact-stickerbook"

import stickerImage from "./assets/stickers/star.svg"
import patternImage from "./assets/sweet-potato-pattern.jpg"

const STORAGE_KEY = "preact-stickerbook-docs:saving"

const DEFAULT_STICKERS: StickerItem[] = [
  {
    id: "sticker-1",
    image: stickerImage,
    alt: "A sticker",
    order: 0,
    position: { x: 0.3, y: 0.4 },
    scale: 0.12,
    rotation: -0.2,
  },
]

function loadStickers(): StickerItem[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : DEFAULT_STICKERS
  } catch {
    return DEFAULT_STICKERS
  }
}

export default function SavingDemo() {
  const book = useStickerbook({
    initialStickers: loadStickers(),
    initialBackgrounds: [{ image: patternImage, type: "pattern" }],
  })

  // stickers are plain data, so they can be saved as JSON as-is
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(book.stickers))
  }, [book.stickers])

  const reset = () => {
    localStorage.removeItem(STORAGE_KEY)
    // new ids remount the stickers, so they pick up the default values
    book.setStickers(
      DEFAULT_STICKERS.map((sticker) => ({ ...sticker, id: `${Date.now()}` }))
    )
  }

  return (
    <div style={{ maxWidth: "400px" }}>
      <button onClick={reset}>Reset</button>

      <Stickerbook
        outputWidth={500}
        outputHeight={500}
        backgrounds={book.backgrounds}
      >
        {book.stickers.map((sticker) => (
          <Sticker
            key={sticker.id}
            id={sticker.id}
            image={sticker.image}
            alt={sticker.alt}
            order={sticker.order}
            initialPosition={sticker.position}
            initialScale={sticker.scale}
            initialRotation={sticker.rotation}
            onPosition={book.onPositionSticker}
            onScale={book.onScaleSticker}
            onRotate={book.onRotateSticker}
          />
        ))}
      </Stickerbook>

      <pre>{JSON.stringify(book.stickers, null, 2)}</pre>
    </div>
  )
}

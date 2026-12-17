import {
  Sticker,
  Stickerbook,
  useStickerbook,
} from "@wethegit/preact-stickerbook"

import stickerImage from "./assets/stickers/star.svg"
import patternImage from "./assets/sweet-potato-pattern.jpg"

export default function BasicDemo() {
  const book = useStickerbook({
    initialStickers: [
      { id: "sticker-1", image: stickerImage, alt: "A sticker", order: 0 },
    ],
    initialBackgrounds: [{ image: patternImage, type: "pattern" }],
  })

  return (
    <div style={{ maxWidth: "400px" }}>
      <button
        onClick={() =>
          book.onAddSticker({ image: stickerImage, alt: "Another sticker" })
        }
      >
        Add a sticker
      </button>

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
            onReorder={book.onReorderSticker}
            onDelete={book.onDeleteSticker}
          />
        ))}
      </Stickerbook>
    </div>
  )
}

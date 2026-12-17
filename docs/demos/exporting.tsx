import { useEffect, useState } from "preact/hooks"
import {
  Sticker,
  Stickerbook,
  exportStickerbook,
  useStickerbook,
} from "@wethegit/preact-stickerbook"

import stickerImage from "./assets/stickers/star.svg"
import patternImage from "./assets/sweet-potato-pattern.jpg"
import frameImage from "./assets/frame.png"

const SIZE = { width: 500, height: 500 }

export default function ExportingDemo() {
  const book = useStickerbook({
    initialStickers: [
      { id: "sticker-1", image: stickerImage, alt: "A sticker", order: 0 },
    ],
    initialBackgrounds: [{ image: patternImage, type: "pattern" }],
    initialFrames: [{ image: frameImage }],
  })
  const [url, setUrl] = useState("")

  // `image` exports are object URLs: free the previous one
  useEffect(() => () => URL.revokeObjectURL(url), [url])

  const exportImage = async () => {
    setUrl(
      await exportStickerbook({
        ...book,
        // twice the board's size; `boardWidth` keeps the pattern in scale
        outputWidth: SIZE.width * 2,
        outputHeight: SIZE.height * 2,
        boardWidth: SIZE.width,
        format: "image",
      })
    )
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
      <div style={{ flex: "1 1 240px", maxWidth: "320px" }}>
        <button onClick={exportImage}>Export</button>

        <Stickerbook
          outputWidth={SIZE.width}
          outputHeight={SIZE.height}
          backgrounds={book.backgrounds}
          frames={book.frames}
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
      </div>

      {url && (
        <a
          href={url}
          download="stickerbook.png"
          style={{ flex: "1 1 240px", maxWidth: "320px" }}
        >
          <img src={url} alt="The exported stickerbook" width={320} />
        </a>
      )}
    </div>
  )
}

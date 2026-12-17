// Type-checks the built package the way an app would use it: through its
// package name and `exports` map, with `skipLibCheck` off, so any problem in
// dist/main.d.ts (or in how it uses Preact's types) fails the check.
import {
  Sticker,
  Stickerbook,
  exportStickerbook,
  useStickerbook,
  type OnErrorHandler,
  type OnPositionHandler,
  type UseStickerbookReturn,
  type Vec2Like,
} from "@wethegit/preact-stickerbook"

const onError: OnErrorHandler = (error, id) => console.error(id, error.message)

// positions go in as any Vec2Like and come out as plain, JSON-safe objects
const start: Vec2Like = [0.25, 0.75]
const savePosition: OnPositionHandler = (position, id) =>
  localStorage.setItem(id, JSON.stringify({ x: position.x, y: position.y }))

export function App() {
  const book: UseStickerbookReturn = useStickerbook({
    initialBackgrounds: [{ image: "background.png", type: "pattern" }],
  })

  const save = async () => {
    const url: string = await exportStickerbook({
      ...book,
      outputWidth: 500,
      outputHeight: 500,
      format: "image",
    })
    return url
  }

  return (
    <>
      <button onClick={save}>Save</button>
      <Stickerbook
        outputWidth={500}
        outputHeight={500}
        backgrounds={book.backgrounds}
      >
        {book.stickers.map((sticker) => (
          <Sticker
            key={sticker.id}
            {...sticker}
            onReorder={book.onReorderSticker}
            onDelete={book.onDeleteSticker}
            onPosition={book.onPositionSticker}
            onError={onError}
          />
        ))}
        <Sticker
          id="saved"
          image="saved.png"
          order={0}
          initialPosition={start}
          onPosition={savePosition}
        />
      </Stickerbook>
    </>
  )
}

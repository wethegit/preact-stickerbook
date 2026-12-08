// Type-checks the built package the way an app would use it: through its
// package name and `exports` map, with `skipLibCheck` off, so any problem in
// dist/main.d.ts (or in how it uses Preact's types) fails the check.
import {
  Sticker,
  Stickerbook,
  exportStickerbook,
  useStickerbook,
  type OnErrorHandler,
  type UseStickerbookReturn,
} from "@wethegit/preact-stickerbook"

const onError: OnErrorHandler = (error, id) => console.error(id, error.message)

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
      </Stickerbook>
    </>
  )
}

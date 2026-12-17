# preact-stickerbook

Preact components for building sticker and collage apps: drag, rotate, scale and layer stickers on an artboard, then export it as an image.

**[Documentation and live demos](https://wethegit.github.io/preact-stickerbook/)**

## Install

```sh
npm install @wethegit/preact-stickerbook
```

Needs Preact `10.15.1` or newer, or Preact 11.

## Usage

```tsx
import {
  Sticker,
  Stickerbook,
  useStickerbook,
} from "@wethegit/preact-stickerbook"
import "@wethegit/preact-stickerbook/style.css"

export function App() {
  const book = useStickerbook({
    initialStickers: [
      { id: "sticker-1", image: "/sticker.png", alt: "A sticker", order: 0 },
    ],
  })

  return (
    <Stickerbook outputWidth={500} outputHeight={500}>
      {book.stickers.map((sticker) => (
        <Sticker
          key={sticker.id}
          {...sticker}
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
  )
}
```

See the [guide](https://wethegit.github.io/preact-stickerbook/guide/getting-started) for saving, backgrounds, exporting, keyboard controls and styling, and the [API reference](https://wethegit.github.io/preact-stickerbook/api/) for every prop and helper.

Upgrading from v5? Read [Migrating to v6](https://wethegit.github.io/preact-stickerbook/guide/migrating-to-v6).

## Development

```sh
git clone git@github.com:wethegit/preact-stickerbook.git
cd preact-stickerbook
npm install
npm run dev        # the playground in src/app.tsx
npm run docs:dev   # the docs site
npm test
```

See [.changeset/README.md](./.changeset/README.md) for changesets and releases.

## License

[ISC](./LICENSE)

# Backgrounds and overlays

Besides stickers, a `Stickerbook` draws three kinds of images, in this order from back to front:

1. **`backgrounds`**, behind everything.
2. **`frames`**, above the backgrounds but behind the stickers. Useful for borders and mats.
3. Your **stickers**.
4. **`foregrounds`**, on top of the stickers.

Each is an array, drawn in order, so you can layer several. Every item takes an `image` (URL, data URL or blob URL) and an optional `alt`.

```tsx
const book = useStickerbook({
  initialBackgrounds: [
    { image: "/paper.jpg", type: "pattern" },
    { image: "/scene.png" },
  ],
  initialFrames: [{ image: "/frame.png" }],
  initialForegrounds: [{ image: "/glitter.png" }],
})

<Stickerbook
  outputWidth={500}
  outputHeight={500}
  backgrounds={book.backgrounds}
  frames={book.frames}
  foregrounds={book.foregrounds}
>
  {/* stickers */}
</Stickerbook>
```

To change them later, use `setBackgrounds`, `setFrames` and `setForegrounds` from `useStickerbook`.

## Background types

A background's `type` decides how it fills the board:

- **`scene`** (the default) covers the whole board, cropping the image if its aspect ratio differs, like CSS `background-size: cover`.
- **`pattern`** tiles the image from the top-left corner. Tiles are the image's own size in board pixels (the `Stickerbook`'s `outputWidth`), so a 100px-wide tile on a 500px-wide board spans a fifth of the board on any screen. When you export at a different size, pass [`boardWidth`](./exporting#size) to keep them in scale.

Frames and foregrounds always cover the board.

The [exporting demo](./exporting) shows a pattern background with a frame.

# Getting started

## Install

```sh
npm install @wethegit/preact-stickerbook
```

Preact is a peer dependency: version `10.15.1` or newer, or Preact 11.

## Add the styles

The components' styles ship as a separate stylesheet. Import it once, for example in your app's entry file:

```ts
import "@wethegit/preact-stickerbook/style.css"
```

## Your first stickerbook

A `Stickerbook` is the artboard. Its `Sticker` children can be dragged, rotated and scaled. The `useStickerbook` hook keeps the stickers, backgrounds and overlays in state, and gives you handlers that record each change.

Try it: drag the sticker, use the corner handle to rotate and scale it, or click it and use the [keyboard](./interaction#keyboard).

<PreactDemo demo="basic" />

<<< @/demos/basic.tsx

`outputWidth` and `outputHeight` set the board's aspect ratio and the size it was designed at. The board itself fills the width of its container, so wrap it in an element sized however your layout needs.

## Next steps

- [Stickers](./stickers): positions, scale and rotation, and the props that control them.
- [Saving and loading](./saving): keep a collage between visits.
- [Backgrounds and overlays](./overlays): backgrounds, frames and foregrounds.
- [Exporting](./exporting): turn the board into an image.

# Stickers

Each sticker is a plain object, a [`StickerItem`](/api/interfaces/StickerItem):

```ts
{
  id: "sticker-1",          // unique; `addSticker` creates one for you
  image: "/sticker.png",    // a URL, data URL or blob URL
  alt: "A sticker",
  order: 0,                 // stacking order, like z-index
  position: { x: 0.5, y: 0.5 },
  scale: 0.1,
  rotation: 0,
}
```

`position`, `scale` and `rotation` are optional. A sticker without them starts in the middle of the board, at the [default scale](#scale), unrotated.

## Units

Every value is measured against the board, not the screen, so a collage looks the same at any size: on a phone, on a desktop and in an export at any resolution.

### Position

The sticker's centre, from `0` to `1` across the board's width (`x`) and height (`y`). `{ x: 0.5, y: 0.5 }` is the middle, `{ x: 0, y: 0 }` the top-left corner.

Positions can be passed in as an `{ x, y }` object, an `[x, y]` array or a wtc-math `Vec2` (any [`Vec2Like`](/api/type-aliases/Vec2Like)). They're always reported back as a plain `{ x, y }`.

### Scale

Half the sticker's shorter side, as a fraction of the board's width. At `0.1` the shorter side spans 20% of the board's width, whatever the image's resolution.

The default is `0.1`, exported as [`DEFAULT_STICKER_SCALE`](/api/variables/DEFAULT_STICKER_SCALE). Change it for a sticker with `defaultScale`.

### Rotation

In radians, clockwise. `Math.PI / 2` is a quarter turn.

## Initial values and callbacks

A `Sticker` keeps its own position, scale and rotation while it's being moved, and reports changes through callbacks:

| Prop                                                 | Purpose                                                                                                    |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `initialPosition`, `initialScale`, `initialRotation` | Where the sticker starts when it mounts                                                                    |
| `defaultScale`                                       | The scale to use when `initialScale` isn't given                                                           |
| `onPosition`, `onScale`, `onRotate`                  | Called with the new value after a change, in the units above                                               |
| `onReorder`                                          | Called when the sticker should move up or down the stack. Without it, stickers aren't reordered            |
| `onDelete`                                           | Called when the sticker's delete button or the Delete key is pressed. Without it, there's no delete button |
| `onError`                                            | Called if the image fails to load. Without it, the error is logged to the console                          |
| `controls`                                           | Turn off moving, rotating or scaling. See [Locking stickers](#locking-stickers)                            |

The initial values are read once, when the sticker mounts. To move a sticker from your own code, give it a new `key` so it remounts with its new initial values.

`useStickerbook` gives you a handler for each callback that records the change in its `stickers` state:

```tsx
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
```

## Managing stickers yourself

If you keep stickers in your own state instead of `useStickerbook`, the same helpers it uses are exported. Each returns a new array and leaves the one you pass in unchanged, so they work in state updaters:

- [`addSticker`](/api/functions/addSticker) adds a sticker on top, with a new `id`.
- [`deleteSticker`](/api/functions/deleteSticker) removes one.
- [`reorderSticker`](/api/functions/reorderSticker) moves one up or down the stack, or to the top or bottom.
- [`patchSticker`](/api/functions/patchSticker) updates one sticker's `position`, `scale` or `rotation`.

An unknown `id` returns the array unchanged, so a late callback for a sticker that has since been deleted is harmless.

```ts
setStickers((stickers) =>
  addSticker({ stickers, sticker: { image: url, alt: "A new sticker" } })
)
```

## Locking stickers

`controls` turns off the changes a user can make to a sticker. Each is allowed unless set to `false`:

```tsx
// a title sticker that can be resized but stays put and upright
<Sticker {...sticker} controls={{ position: false, rotate: false }} />
```

| Control    | Turns off                                                                                                                               |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `position` | Dragging, the arrow keys, and the align and centre keys (<kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> <kbd>C</kbd> <kbd>V</kbd>) |
| `rotate`   | Rotating with the corner handle and <kbd>,</kbd> / <kbd>.</kbd>                                                                         |
| `scale`    | Scaling with the corner handle and <kbd>+</kbd> / <kbd>-</kbd>                                                                          |

With both `rotate` and `scale` off, the corner handle is hidden. A fully locked sticker can still be focused, brought forward or back, and deleted: use `onReorder` and `onDelete` to control those.

`controls` is part of `StickerItem`, so it's saved and loaded with the rest of the sticker. Set it when you add one:

```ts
setStickers((stickers) =>
  addSticker({
    stickers,
    sticker: { image: "title.png", controls: { position: false } },
  })
)
```

It replaces `disableRotation`, which still works as `controls: { rotate: false }` but is deprecated.

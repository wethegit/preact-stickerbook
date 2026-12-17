# Pointer and keyboard

## Pointer

Stickers work with a mouse, pen or touch:

- **Drag** a sticker to move it.
- **Drag the corner handle** to rotate and scale it together. With `disableRotation`, the handle only scales.
- **Click the ×** to delete it. The button only appears when the sticker has an `onDelete` handler.

Pressing a sticker focuses it, shows its handles and, with an `onReorder` handler, brings it to the front.

Transparent parts of a sticker's image don't count as the sticker: pressing one goes through to the sticker underneath. A pixel with less than about 6% opacity counts as transparent.

## Keyboard

Focus a sticker by tabbing to it or clicking it. Hold <kbd>Shift</kbd> to make any step ten times bigger.

| Keys                                                               | Action                                                                                       |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd>                | Move by 1 pixel                                                                              |
| <kbd>+</kbd> / <kbd>-</kbd>                                        | Scale up / down                                                                              |
| <kbd>.</kbd> / <kbd>,</kbd> (or <kbd>&gt;</kbd> / <kbd>&lt;</kbd>) | Rotate clockwise / anticlockwise, unless `disableRotation` is set                            |
| <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>                | Align to the top, left, bottom or right edge                                                 |
| <kbd>C</kbd> / <kbd>V</kbd>                                        | Centre horizontally / vertically                                                             |
| <kbd>[</kbd> / <kbd>]</kbd>                                        | Bring forward / send backward. With <kbd>Shift</kbd>, to the front / back. Needs `onReorder` |
| <kbd>Delete</kbd> or <kbd>Backspace</kbd>                          | Delete. Needs `onDelete`                                                                     |

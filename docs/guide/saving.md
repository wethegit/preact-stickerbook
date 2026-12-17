# Saving and loading

Stickers are plain data: positions are `{ x, y }` objects and everything else is a string or a number. Save `stickers` as JSON wherever you like, and pass it back to `useStickerbook` as `initialStickers` to restore the collage.

This demo saves to `localStorage` after every change. Move the sticker and reload the page.

<PreactDemo demo="saving" />

<<< @/demos/saving.tsx

Because positions and scales are [relative to the board](./stickers#units), a saved collage restores correctly on a screen of any size.

::: tip Blob and data URLs
Blob URLs (`blob:...`) only last as long as the page that made them. If users can add their own images, upload them and save the uploaded URL, or save a data URL instead.
:::

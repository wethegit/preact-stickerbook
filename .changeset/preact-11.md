---
"@wethegit/preact-stickerbook": minor
---

Support Preact 11: the peer range is now `^10.13.1 || ^11.0.0`.

- Fix the published type for `Sticker`, which returned the `JSX` namespace rather than `JSX.Element`. Apps type-checking their dependencies (`skipLibCheck: false`) got "Cannot use namespace 'JSX' as a type".
- The library's type declarations need Preact 10.15.1 or newer (that's when `preact/hooks` started exporting `Dispatch`); at runtime it works from 10.13.1.

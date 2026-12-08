---
"@wethegit/preact-stickerbook": patch
---

Packaging updates:

- `preact` is now only a peer dependency, avoiding duplicate copies of Preact in consuming apps.
- The `exports` map includes a `types` condition, so TypeScript resolves the bundled declarations under `moduleResolution: "bundler"`/`"node16"`.
- All `preact/*` subpath imports (including `preact/jsx-runtime`) are kept external.

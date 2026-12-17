---
"@wethegit/preact-stickerbook": patch
---

Backgrounds whose image URL contains quotes, spaces or parentheses now show in the preview. The URL was put in an unquoted CSS `url()`, which the browser rejected, so backgrounds such as inlined SVG data URLs were silently missing (they were still drawn in exports).

import DefaultTheme from "vitepress/theme"
import type { Theme } from "vitepress"

import PreactDemo from "./PreactDemo.vue"
import "./custom.css"

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component("PreactDemo", PreactDemo)
  },
} satisfies Theme

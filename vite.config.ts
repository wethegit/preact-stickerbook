import { defineConfig } from "vitest/config"
import { resolve } from "node:path"
import preact from "@preact/preset-vite"
import dts from "vite-plugin-dts"

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    preact(),
    dts({
      bundleTypes: true,
      include: ["src/lib"],
      exclude: ["**/*.test.{ts,tsx}"],
    }),
  ],
  resolve: {
    // the playground runs the docs' showcase, which imports the package by
    // name; point that at the source
    alias: [
      {
        find: /^@wethegit\/preact-stickerbook$/,
        replacement: resolve(import.meta.dirname, "src/lib/index.tsx"),
      },
    ],
  },
  build: {
    copyPublicDir: false,
    target: "esnext",
    lib: {
      entry: {
        "preact-stickerbook": resolve(import.meta.dirname, "src/lib/index.tsx"),
      },
      formats: ["es"],
      // keep the historical `dist/style.css` path; Vite 6+ otherwise names
      // the stylesheet after the package
      cssFileName: "style",
    },
    rollupOptions: {
      // never bundle preact or any of its subpath entries (hooks, jsx-runtime…)
      external: [/^preact(\/.*)?$/],
    },
  },
  test: {
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
    unstubGlobals: true,
  },
})

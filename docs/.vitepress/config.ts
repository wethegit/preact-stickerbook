import { existsSync, readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { defineConfig, type DefaultTheme } from "vitepress"

const root = (path: string) =>
  fileURLToPath(new URL(`../../${path}`, import.meta.url))

// written by `npm run docs:api` (TypeDoc); missing until that has run
const apiSidebarFile = root("docs/api/typedoc-sidebar.json")
const apiSidebar: DefaultTheme.SidebarItem[] = existsSync(apiSidebarFile)
  ? JSON.parse(readFileSync(apiSidebarFile, "utf8"))
  : []

export default defineConfig({
  title: "preact-stickerbook",
  description:
    "Preact components for building sticker and collage apps: drag, rotate, scale and export.",
  base: "/preact-stickerbook/",
  cleanUrls: true,
  lastUpdated: true,

  themeConfig: {
    nav: [
      { text: "Demo", link: "/demo" },
      { text: "Guide", link: "/guide/getting-started" },
      { text: "API", link: "/api/" },
      {
        text: "Changelog",
        link: "https://github.com/wethegit/preact-stickerbook/blob/main/CHANGELOG.md",
      },
    ],

    sidebar: {
      "/guide/": [
        {
          text: "Guide",
          items: [
            { text: "Getting started", link: "/guide/getting-started" },
            { text: "Stickers", link: "/guide/stickers" },
            { text: "Saving and loading", link: "/guide/saving" },
            { text: "Backgrounds and overlays", link: "/guide/overlays" },
            { text: "Exporting", link: "/guide/exporting" },
            { text: "Pointer and keyboard", link: "/guide/interaction" },
            { text: "Styling", link: "/guide/styling" },
          ],
        },
        {
          text: "Upgrading",
          items: [{ text: "Migrating to v6", link: "/guide/migrating-to-v6" }],
        },
      ],
      "/api/": [{ text: "API reference", link: "/api/", items: apiSidebar }],
    },

    socialLinks: [
      {
        icon: "github",
        link: "https://github.com/wethegit/preact-stickerbook",
      },
      {
        icon: "npm",
        link: "https://www.npmjs.com/package/@wethegit/preact-stickerbook",
      },
    ],

    editLink: {
      pattern:
        "https://github.com/wethegit/preact-stickerbook/edit/main/docs/:path",
    },

    search: { provider: "local" },
  },

  vite: {
    // the live demos are Preact; VitePress itself is Vue
    esbuild: { jsx: "automatic", jsxImportSource: "preact" },
    // VitePress 1 bundles Vite 5, which defaults to Sass's deprecated legacy API
    css: { preprocessorOptions: { scss: { api: "modern-compiler" } } },
    resolve: {
      // demos import the package by name but run against the source, so the
      // docs always show the code they document
      alias: [
        {
          find: /^@wethegit\/preact-stickerbook$/,
          replacement: root("src/lib/index.tsx"),
        },
      ],
    },
  },
})

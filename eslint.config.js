import js from "@eslint/js"
import tseslint from "typescript-eslint"
import reactHooks from "eslint-plugin-react-hooks"
import prettier from "eslint-config-prettier"
import globals from "globals"

export default tseslint.config(
  {
    ignores: [
      "dist",
      "node_modules",
      "coverage",
      "docs/api",
      "docs/.vitepress/cache",
      "docs/.vitepress/dist",
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "@typescript-eslint/consistent-type-imports": "error",
      // allow omitting props with `{ unwanted: _, ...rest }`
      "@typescript-eslint/no-unused-vars": [
        "error",
        { ignoreRestSiblings: true },
      ],
    },
  },
  {
    files: ["*.config.{js,ts}", "scripts/**/*.js", "docs/.vitepress/*.ts"],
    languageOptions: { globals: globals.node },
  },
  prettier
)

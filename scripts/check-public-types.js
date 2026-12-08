// Fails if the bundled type declarations contain a type, function or
// constant that isn't exported. Anything in the bundle is reachable from the
// public API, so it should be importable by consumers too.
import { readFileSync } from "node:fs"

const file = new URL("../dist/main.d.ts", import.meta.url)
const source = readFileSync(file, "utf8")

const unexported = [
  ...source.matchAll(
    /^(?:declare )?(?:interface|type|function|const|enum|class) ([A-Za-z0-9_$]+)/gm
  ),
].map(([, name]) => name)

if (unexported.length) {
  console.error(
    `dist/main.d.ts uses types the package doesn't export; export them from src/lib/index.tsx:\n${unexported
      .map((name) => `  - ${name}`)
      .join("\n")}`
  )
  process.exit(1)
}

console.log("All types in dist/main.d.ts are exported.")

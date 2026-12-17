// The playground runs the same showcase as the docs' demo page, against the
// library's source. Edit docs/demos/showcase.tsx to change it.
import Showcase from "../docs/demos/showcase"

export function App() {
  return (
    <main style={{ margin: "0 auto", maxWidth: "1152px", padding: "24px" }}>
      <h1 style={{ fontFamily: "system-ui, sans-serif", fontSize: "24px" }}>
        preact-stickerbook playground
      </h1>
      <Showcase />
    </main>
  )
}

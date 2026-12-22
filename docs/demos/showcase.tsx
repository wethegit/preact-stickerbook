import { useEffect, useMemo, useRef, useState } from "preact/hooks"
import {
  Sticker,
  Stickerbook,
  addSticker,
  exportStickerbook,
  useStickerbook,
  type BackgroundItem,
  type ExportMimeType,
  type StickerControls,
  type StickerItem,
} from "@wethegit/preact-stickerbook"

import star from "./assets/stickers/star.svg"
import heart from "./assets/stickers/heart.svg"
import cloud from "./assets/stickers/cloud.svg"
import sun from "./assets/stickers/sun.svg"
import bolt from "./assets/stickers/bolt.svg"
import flower from "./assets/stickers/flower.svg"
import rainbow from "./assets/stickers/rainbow.svg"
import bubble from "./assets/stickers/bubble.svg"
import dots from "./assets/dots.svg"
import sweetPotatoes from "./assets/sweet-potato-pattern.jpg"
import pinkBurst from "./assets/pink-burst.png"
import frame from "./assets/frame.png"
import sparkles from "./assets/sparkles.svg"

import "./showcase.css"

/** The board is designed at this size; exports are larger */
const BOARD = { width: 500, height: 500 }
const EXPORT_SCALE = 3
const STORAGE_KEY = "preact-stickerbook-showcase"

const TRAY = [
  { image: star, alt: "Star" },
  { image: heart, alt: "Heart" },
  { image: cloud, alt: "Cloud" },
  { image: sun, alt: "Sun" },
  { image: bolt, alt: "Lightning bolt" },
  { image: flower, alt: "Flower" },
  { image: rainbow, alt: "Rainbow" },
  { image: bubble, alt: "Speech bubble" },
]

const BACKGROUNDS: Record<string, { label: string; items: BackgroundItem[] }> =
  {
    dots: { label: "Dotted paper", items: [{ image: dots, type: "pattern" }] },
    potatoes: {
      label: "Sweet potatoes",
      items: [{ image: sweetPotatoes, type: "pattern" }],
    },
    burst: {
      label: "Pink burst",
      items: [{ image: pinkBurst, type: "scene" }],
    },
  }

const CONTROLS: { key: keyof StickerControls; label: string }[] = [
  { key: "position", label: "Move" },
  { key: "rotate", label: "Rotate" },
  { key: "scale", label: "Scale" },
]

// a GIPHY key for this demo only
const GIPHY_URL = `https://api.giphy.com/v1/stickers/random?api_key=a8s5d1Dw5bitDbTPHgVHVfaYv0cRAQf8`

interface Saved {
  stickers: StickerItem[]
  background: string
  frame: boolean
  sparkles: boolean
}

const DEFAULTS: Saved = {
  stickers: [
    {
      id: "rainbow",
      image: rainbow,
      alt: "Rainbow",
      order: 0,
      position: { x: 0.5, y: 0.42 },
      scale: 0.2,
      rotation: 0,
      // pinned in place to show off `controls`; it can still be resized
      controls: { position: false, rotate: false },
    },
    {
      id: "cloud",
      image: cloud,
      alt: "Cloud",
      order: 1,
      position: { x: 0.28, y: 0.55 },
      scale: 0.12,
      rotation: -0.15,
    },
    {
      id: "star",
      image: star,
      alt: "Star",
      order: 2,
      position: { x: 0.72, y: 0.68 },
      scale: 0.11,
      rotation: 0.25,
    },
  ],
  background: "dots",
  frame: false,
  sparkles: true,
}

function load(): Saved {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? { ...DEFAULTS, ...JSON.parse(saved) } : DEFAULTS
  } catch {
    return DEFAULTS
  }
}

const random = (min: number, max: number) => min + Math.random() * (max - min)

/** Reads an image file as a data URL, scaled down so it fits in storage */
async function readImage(file: File, maxSize = 512): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const ratio = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(bitmap.width * ratio)
  canvas.height = Math.round(bitmap.height * ratio)
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL("image/png")
}

export default function Showcase() {
  const initial = useMemo(load, [])
  const [background, setBackground] = useState(initial.background)
  const [hasFrame, setHasFrame] = useState(initial.frame)
  const [hasSparkles, setHasSparkles] = useState(initial.sparkles)
  const [status, setStatus] = useState("")
  const [busy, setBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const book = useStickerbook({ initialStickers: initial.stickers })
  const { stickers, setStickers } = book

  // the last sticker focused, for the "Selected sticker" panel
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = stickers.find((sticker) => sticker.id === selectedId)

  const onBoardFocus = (e: FocusEvent) => {
    const id = (e.target as Element).closest<HTMLElement>("[data-id]")?.dataset
      .id
    if (id) setSelectedId(id)
  }

  const setControl = (key: keyof StickerControls, allowed: boolean) =>
    setStickers((stickers) =>
      stickers.map((sticker) =>
        sticker.id === selectedId
          ? { ...sticker, controls: { ...sticker.controls, [key]: allowed } }
          : sticker
      )
    )

  const backgrounds = (BACKGROUNDS[background] ?? BACKGROUNDS.dots).items
  const frames = useMemo(() => (hasFrame ? [{ image: frame }] : []), [hasFrame])
  const foregrounds = useMemo(
    () => (hasSparkles ? [{ image: sparkles }] : []),
    [hasSparkles]
  )

  // stickers are plain data, so the whole board saves as JSON
  useEffect(() => {
    const saved: Saved = {
      stickers,
      background,
      frame: hasFrame,
      sparkles: hasSparkles,
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
    } catch {
      setStatus("Couldn't save: your browser's storage is full.")
    }
  }, [stickers, background, hasFrame, hasSparkles])

  const add = (sticker: { image: string; alt: string }) =>
    setStickers((stickers) =>
      addSticker({
        stickers,
        sticker: {
          ...sticker,
          position: { x: random(0.3, 0.7), y: random(0.3, 0.7) },
          rotation: random(-0.3, 0.3),
        },
      })
    )

  const addFromGiphy = async () => {
    setStatus("")
    try {
      const { data } = await fetch(GIPHY_URL).then((res) => res.json())
      add({ image: data.images.fixed_height.url, alt: data.title || "GIF" })
    } catch {
      setStatus("Couldn't reach GIPHY. Try again in a moment.")
    }
  }

  const upload = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ""
    if (!file) return
    try {
      add({ image: await readImage(file), alt: file.name })
    } catch {
      setStatus("That file couldn't be read as an image.")
    }
  }

  const exportBoard = <T extends "image" | "blob">(
    format: T,
    mimeType: ExportMimeType = "image/png"
  ) =>
    exportStickerbook({
      stickers,
      backgrounds,
      frames,
      foregrounds,
      outputWidth: BOARD.width * EXPORT_SCALE,
      outputHeight: BOARD.height * EXPORT_SCALE,
      // keeps pattern backgrounds the same size relative to the board
      boardWidth: BOARD.width,
      format,
      mimeType,
      // used by JPEG, ignored by PNG
      quality: 0.9,
    })

  const download = async (mimeType: ExportMimeType) => {
    setBusy(true)
    setStatus("")
    try {
      const url = await exportBoard("image", mimeType)
      const link = document.createElement("a")
      link.href = url
      link.download = `stickerbook.${mimeType === "image/jpeg" ? "jpg" : "png"}`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      setStatus(`Export failed: ${(error as Error).message}`)
    } finally {
      setBusy(false)
    }
  }

  const canShare =
    typeof navigator !== "undefined" &&
    "canShare" in navigator &&
    navigator.canShare({
      files: [new File([], "test.png", { type: "image/png" })],
    })

  const share = async () => {
    setBusy(true)
    setStatus("")
    try {
      const blob = await exportBoard("blob")
      const file = new File([blob], "stickerbook.png", { type: "image/png" })
      await navigator.share({ files: [file], title: "My stickerbook" })
    } catch (error) {
      // closing the share sheet isn't an error
      if ((error as Error).name !== "AbortError")
        setStatus(`Sharing failed: ${(error as Error).message}`)
    } finally {
      setBusy(false)
    }
  }

  const reset = () => {
    setBackground(DEFAULTS.background)
    setHasFrame(DEFAULTS.frame)
    setHasSparkles(DEFAULTS.sparkles)
    // new ids remount the stickers at their default positions
    setStickers(
      DEFAULTS.stickers.map((sticker) => ({
        ...sticker,
        id: `${sticker.id}-${Date.now()}`,
      }))
    )
  }

  return (
    <div class="showcase">
      <div class="showcase__board" onFocusIn={onBoardFocus}>
        <Stickerbook
          outputWidth={BOARD.width}
          outputHeight={BOARD.height}
          backgrounds={backgrounds}
          frames={frames}
          foregrounds={foregrounds}
        >
          {stickers.map((sticker) => (
            <Sticker
              key={sticker.id}
              id={sticker.id}
              image={sticker.image}
              alt={sticker.alt}
              order={sticker.order}
              initialPosition={sticker.position}
              initialScale={sticker.scale}
              initialRotation={sticker.rotation}
              controls={sticker.controls}
              data-id={sticker.id}
              data-pinned={sticker.controls?.position === false || undefined}
              onPosition={book.onPositionSticker}
              onScale={book.onScaleSticker}
              onRotate={book.onRotateSticker}
              onReorder={book.onReorderSticker}
              onDelete={book.onDeleteSticker}
              onError={() =>
                setStatus(`"${sticker.alt ?? "A sticker"}" couldn't load.`)
              }
            />
          ))}
        </Stickerbook>
        <p class="showcase__hint">
          Drag to move. Drag the corner handle to rotate and scale. Click a
          sticker and use the keyboard: arrows move, + and − scale, &lt; and
          &gt; rotate, [ and ] reorder, Delete removes. The rainbow is pinned:
          select it to change that.
        </p>
      </div>

      <div class="showcase__panel">
        <section>
          <h3>Stickers</h3>
          <div class="showcase__tray">
            {TRAY.map((sticker) => (
              <button
                key={sticker.alt}
                class="showcase__tray-item"
                title={`Add ${sticker.alt.toLowerCase()}`}
                onClick={() => add(sticker)}
              >
                <img src={sticker.image} alt={`Add ${sticker.alt}`} />
              </button>
            ))}
          </div>
          <div class="showcase__row">
            <button onClick={() => fileInput.current?.click()}>
              Upload an image
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              hidden
              onChange={upload}
            />
            <button onClick={addFromGiphy}>Random GIPHY sticker</button>
          </div>
        </section>

        <section>
          <h3>Selected sticker</h3>
          {selected ? (
            <>
              <p class="showcase__note">
                {selected.alt || "Sticker"}: allow it to…
              </p>
              <div class="showcase__row">
                {CONTROLS.map(({ key, label }) => (
                  <label key={key} class="showcase__option">
                    <input
                      type="checkbox"
                      checked={selected.controls?.[key] !== false}
                      onChange={(e) => setControl(key, e.currentTarget.checked)}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </>
          ) : (
            <p class="showcase__note">
              Click a sticker to choose whether it can move, rotate or scale.
            </p>
          )}
        </section>

        <section>
          <h3>Background</h3>
          <div class="showcase__row">
            {Object.entries(BACKGROUNDS).map(([key, { label }]) => (
              <label key={key} class="showcase__option">
                <input
                  type="radio"
                  name="showcase-background"
                  checked={background === key}
                  onChange={() => setBackground(key)}
                />
                {label}
              </label>
            ))}
          </div>
          <div class="showcase__row">
            <label class="showcase__option">
              <input
                type="checkbox"
                checked={hasFrame}
                onChange={(e) => setHasFrame(e.currentTarget.checked)}
              />
              Gold frame
            </label>
            <label class="showcase__option">
              <input
                type="checkbox"
                checked={hasSparkles}
                onChange={(e) => setHasSparkles(e.currentTarget.checked)}
              />
              Sparkles on top
            </label>
          </div>
        </section>

        <section>
          <h3>Save</h3>
          <div class="showcase__row">
            <button
              class="showcase__primary"
              disabled={busy}
              onClick={() => download("image/png")}
            >
              Download PNG ({BOARD.width * EXPORT_SCALE}px)
            </button>
            <button disabled={busy} onClick={() => download("image/jpeg")}>
              JPEG
            </button>
            {canShare && (
              <button disabled={busy} onClick={share}>
                Share
              </button>
            )}
            <button onClick={reset}>Start over</button>
          </div>
          <p class="showcase__note">
            Your board is saved in this browser as you go.
          </p>
        </section>

        {status && (
          <p class="showcase__status" role="status">
            {status}
          </p>
        )}

        <a
          class="showcase__giphy"
          href="https://giphy.com/"
          target="_blank"
          rel="noreferrer"
        >
          GIFs powered by GIPHY
        </a>
      </div>
    </div>
  )
}

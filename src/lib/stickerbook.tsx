import type { JSX } from "preact"
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useReducer,
  useState,
} from "preact/hooks"

import { StickerbookContext } from "./stickerbook-context"
import { classnames } from "./helpers/classnames"
import { cssUrl } from "./helpers/cssUrl"
import type {
  BackgroundDetailsReducer,
  BackgroundDimensions,
  StickerbookDimensions,
  StickerbookProps,
} from "./types"

import styles from "./stickerbook.module.scss"

/** Inline styles for a `pattern` background (Preact 11 moved `JSX.CSSProperties`) */
interface BackgroundStyle {
  backgroundPosition?: string
  backgroundRepeat?: string
  backgroundSize?: string
}

export function Stickerbook({
  backgrounds = [],
  foregrounds = [],
  frames,
  outputHeight = 500,
  outputWidth = 500,
  children,
  className,
  ...props
}: StickerbookProps): JSX.Element {
  const [dimensions, setDimensions] = useState<StickerbookDimensions>({
    width: outputWidth,
    height: outputHeight,
    percentageShift: 1,
    rendered: false,
  })
  const [backgroundDetails, setBackgroundDetails] = useReducer<
    BackgroundDimensions[],
    BackgroundDetailsReducer
  >(imageDetailsReducer, [])
  const mainRef = useRef<HTMLDivElement | null>(null)
  const parentRef = useRef<HTMLDivElement | null>(null)

  const foregroundIndex = useMemo(
    () =>
      children && Array.isArray(children) ? children.flat().length + 2 : 2,
    [children]
  )

  // Determine CSS styles for the Background image element,
  // based on the type of background ("scene" or "pattern")
  const backgroundStyles = useMemo<BackgroundStyle[]>(() => {
    if (!backgrounds.length || !backgroundDetails.length) return [{}]

    return backgrounds.map((bg, i) => {
      // anything but a pattern is a scene, which the stylesheet covers
      if (bg.type !== "pattern" || !backgroundDetails[i]) return {}

      // calculate new size based on generated image
      // backgrounds should base themselves on the size of the stickerbook
      const bgSize =
        (backgroundDetails[i].width * dimensions.width) / outputWidth
      return {
        backgroundPosition: "left top",
        backgroundRepeat: "repeat",
        backgroundSize: `${bgSize}px auto`,
      }
    })
  }, [backgroundDetails, dimensions.width, backgrounds, outputWidth])

  // Measure synchronously on mount (so stickers render on the first frame),
  // then follow the wrapper's size. Observing the element rather than the
  // window also catches container-only resizes (sidebars, grid changes, etc).
  useLayoutEffect(() => {
    const parent = parentRef.current
    if (!parent) return

    const measure = () => {
      const width = parent.offsetWidth
      // hidden (e.g. display: none); wait for the observer to report a size
      if (!width) return

      const height = (width * outputHeight) / outputWidth

      setDimensions((cur) => {
        if (cur.rendered && cur.width === width && cur.height === height)
          return cur

        return {
          width,
          height,
          percentageShift: width / cur.width,
          rendered: true,
        }
      })
    }

    measure()

    const observer = new ResizeObserver(measure)
    observer.observe(parent)

    return () => observer.disconnect()
  }, [outputWidth, outputHeight])

  // when background array changes, load each image
  // and save the image's original size
  useEffect(() => {
    if (!backgrounds.length) return

    backgrounds.forEach((bg, index) => {
      if (bg.image) {
        const img = new Image()

        img.onload = (e) => {
          const img = e.target as HTMLImageElement
          const width = img.width
          const height = img.height

          setBackgroundDetails({ index, dimensions: { width, height } })
        }

        img.src = bg.image
      }
    })
  }, [backgrounds])

  return (
    // this first div is fluid and will help us get the dimensions
    // for the stickerbook itself
    <div
      role="region"
      aria-label="Stickerbook"
      className={classnames([styles.Stickerbook, className])}
      ref={parentRef}
      {...props}
    >
      <div
        ref={mainRef}
        style={{
          width: `${dimensions.width}px`,
          height: `${dimensions.height}px`,
        }}
        data-stickerbook-container
      >
        {backgrounds.length > 0
          ? backgrounds.map((bg, i) => {
              if (!bg.image) return null

              return (
                <div
                  key={i}
                  role="img"
                  className={styles.Stickerbook__background}
                  style={{
                    backgroundImage: cssUrl(bg.image),
                    ...backgroundStyles[i],
                  }}
                  aria-label={bg.alt || ""}
                  data-stickerbook-background={i}
                />
              )
            })
          : null}

        {frames && frames?.length > 0
          ? frames.map(({ image, alt }, i) => {
              if (!image) return null

              return (
                <img
                  key={`frame-${image}-${i}`}
                  src={image}
                  alt={alt || ""}
                  className={styles.Stickerbook__frame}
                  data-stickerbook-frame
                />
              )
            })
          : null}

        <StickerbookContext.Provider
          value={{
            parentRef: parentRef.current,
            mainRef: mainRef.current,
            dimensions,
          }}
        >
          {dimensions.rendered && children}
        </StickerbookContext.Provider>

        {foregrounds.length > 0 &&
          foregrounds.map((fg, i) => {
            if (!fg.image) return null

            return (
              <img
                key={i}
                src={fg.image}
                alt={fg.alt || ""}
                className={styles.Stickerbook__foreground}
                data-stickerbook-foreground={i}
                style={{ zIndex: foregroundIndex + i }}
              />
            )
          })}
      </div>
    </div>
  )
}

function imageDetailsReducer(
  state: BackgroundDimensions[],
  { index, dimensions }: BackgroundDetailsReducer
): BackgroundDimensions[] {
  if (isNaN(index) || !dimensions) return state
  const newState = [...state]
  newState[index] = dimensions

  return newState
}

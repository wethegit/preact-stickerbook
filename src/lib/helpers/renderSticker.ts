import { Vec2, Mat3 } from "wtc-math"

import type { StickerItem } from "../types"

type Size = [number, number]

/**
 * Used for stickers that have no `position`, `scale` or `rotation` yet, e.g.
 * ones exported before they were ever mounted or moved. These match what
 * `Sticker` does on mount: centred, unrotated, at 0.3× the image's size.
 */
const STICKER_DEFAULTS = {
  position: { x: 0.5, y: 0.5 },
  rotation: 0,
  /** A plain multiplier of the image's size, like `Sticker`'s `defaultScale`. */
  imageScale: 0.3,
} as const

const vert = `#version 300 es
in vec2 position;
in vec2 uv;
out vec2 v_uv;
uniform vec2 u_resolution;
uniform mat3 u_transform;
void main() {
  v_uv = uv;
  vec2 pos = (vec3(position, 1) * u_transform).xy;
  gl_Position = vec4(pos / u_resolution * 2., 0, 1);
}`

const frag = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 color;
uniform sampler2D s_main;
void main() {
  color = texture(s_main, v_uv);
}`

// A unit quad centred on the origin: x, y, u, v per vertex.
// prettier-ignore
const QUAD = new Float32Array([
  -0.5, -0.5, 0, 0,
   0.5, -0.5, 1, 0,
   0.5,  0.5, 1, 1,
   0.5,  0.5, 1, 1,
  -0.5,  0.5, 0, 1,
  -0.5, -0.5, 0, 0,
])

interface Renderer {
  canvas: HTMLCanvasElement
  gl: WebGL2RenderingContext
  maxTextureSize: number
  uniforms: {
    resolution: WebGLUniformLocation | null
    transform: WebGLUniformLocation | null
  }
}

let renderer: Renderer | null = null

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
    throw Error(
      `Sticker shader failed to compile: ${gl.getShaderInfoLog(shader)}`
    )
  return shader
}

function createRenderer(): Renderer {
  const canvas = document.createElement("canvas")
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: false,
    preserveDrawingBuffer: true,
  })
  if (!gl) throw Error("Exporting stickers requires WebGL2")

  const program = gl.createProgram()
  const vs = compile(gl, gl.VERTEX_SHADER, vert)
  const fs = compile(gl, gl.FRAGMENT_SHADER, frag)
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.bindAttribLocation(program, 0, "position")
  gl.bindAttribLocation(program, 1, "uv")
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(
      `Sticker shader failed to link: ${gl.getProgramInfoLog(program)}`
    )
  gl.deleteShader(vs)
  gl.deleteShader(fs)

  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, QUAD, gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0)
  gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8)

  gl.useProgram(program)
  gl.uniform1i(gl.getUniformLocation(program, "s_main"), 0)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  gl.clearColor(0, 0, 0, 0)

  return {
    canvas,
    gl,
    maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
    uniforms: {
      resolution: gl.getUniformLocation(program, "u_resolution"),
      transform: gl.getUniformLocation(program, "u_transform"),
    },
  }
}

/**
 * Images bigger than the GPU's texture limit (often 4096 on phones) can't be
 * uploaded and would draw nothing, so they're scaled down to fit. Only the
 * texture's resolution changes; the sticker keeps its size.
 */
function fitToTextureSize(image: HTMLImageElement, max: number) {
  const ratio = max / Math.max(image.width, image.height)
  if (ratio >= 1) return image

  const fitted = document.createElement("canvas")
  fitted.width = Math.max(1, Math.floor(image.width * ratio))
  fitted.height = Math.max(1, Math.floor(image.height * ratio))
  fitted.getContext("2d")!.drawImage(image, 0, 0, fitted.width, fitted.height)
  return fitted
}

/**
 * Sizes the canvas to `width` × `height`, which also clears it. Past a pixel
 * budget (about 33 MP in Chrome) the browser silently gives a resized WebGL
 * canvas a smaller drawing buffer, and in Chrome that canvas can then no
 * longer be drawn onto another one. Shrinking the canvas to the buffer it was
 * given keeps the two the same size.
 */
function sizeCanvas(
  gl: WebGL2RenderingContext,
  canvas: HTMLCanvasElement,
  width: number,
  height: number
) {
  canvas.width = width
  canvas.height = height

  const bufferWidth = gl.drawingBufferWidth
  const bufferHeight = gl.drawingBufferHeight
  if (bufferWidth < width || bufferHeight < height) {
    canvas.width = bufferWidth
    canvas.height = bufferHeight
  }
}

const isFiniteNumber = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n)

/**
 * Draws one sticker, transformed, onto a transparent canvas of `canvasSize`.
 * The canvas is shared between calls, so draw it somewhere before calling
 * this again.
 *
 * For a very large `canvasSize` the canvas can come back smaller than asked
 * for (see `sizeCanvas`), with the sticker in the same relative place, so
 * always draw it at `canvasSize` rather than its natural size.
 */
export function renderSticker(
  sticker: StickerItem,
  loadedImage: HTMLImageElement,
  canvasSize: Size
) {
  // A lost context (e.g. GPU reset or too many contexts) can't be reused.
  if (!renderer || renderer.gl.isContextLost()) renderer = createRenderer()

  const { gl, canvas, uniforms, maxTextureSize } = renderer

  // Everything is positioned in output pixels; the viewport maps that onto
  // however big the canvas actually is.
  const [width, height] = canvasSize
  sizeCanvas(gl, canvas, width, height)
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
  gl.clear(gl.COLOR_BUFFER_BIT)

  const dims = new Vec2(width, height)
  const d = new Vec2(loadedImage.width, loadedImage.height)

  // read the raw components: Vec2 turns NaN into 0, which would hide a
  // broken position instead of falling back to the default
  const p = sticker.position
  const [px, py] = Array.isArray(p) ? p : [p?.x, p?.y]
  const hasPosition = isFiniteNumber(px) && isFiniteNumber(py)
  const { x, y } = hasPosition ? { x: px, y: py } : STICKER_DEFAULTS.position

  const position = new Vec2(x, 1 - y)
  position.multiply(dims).subtract(dims.scaleNew(0.5))

  const scale = isFiniteNumber(sticker.scale)
    ? (sticker.scale * width) / Math.min(d.x, d.y) / 0.5
    : STICKER_DEFAULTS.imageScale

  const a = isFiniteNumber(sticker.rotation)
    ? sticker.rotation
    : STICKER_DEFAULTS.rotation

  const size = new Mat3(d.width, 0, 0, 0, d.height, 0, 0, 0, 1)
  // prettier-ignore
  const rotation = new Mat3(
    Math.cos(a), Math.sin(a), 0,
    -Math.sin(a), Math.cos(a), 0,
    0, 0, 1
  )
  // prettier-ignore
  const transform = new Mat3(
    scale, 0, position.x,
    0, scale, position.y,
    0, 0, 1
  )
  const matrix = size.multiplyNew(rotation).multiply(transform)

  const texture = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    fitToTextureSize(loadedImage, maxTextureSize)
  )
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR
  )
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.generateMipmap(gl.TEXTURE_2D)

  gl.uniform2f(uniforms.resolution, width, height)
  gl.uniformMatrix3fv(uniforms.transform, false, matrix.array)
  gl.drawArrays(gl.TRIANGLES, 0, 6)

  gl.deleteTexture(texture)

  return canvas
}

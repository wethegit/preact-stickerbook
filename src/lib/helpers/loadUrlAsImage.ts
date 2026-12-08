/** Long data URLs would swamp an error message */
export const shortUrl = (url: string) =>
  url.length > 100 ? `${url.slice(0, 100)}…` : url

// Helpers function to create images from paths
export function loadUrlAsImage(item: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = () => reject(Error(`Failed to load image: ${shortUrl(item)}`))
    img.src = item
  })
}

import * as T from 'three'

// One immutable tile per scan for the lifetime of the renderer. The small
// fallback keeps headless route simulation independent of image decoders.
const tiles = new Map()
const pending = []
export function surfaceMap(name, normal = false) {
  const key = name + (normal ? '_nor_gl' : '_diff')
  if (!tiles.has(key)) {
    const tex = new T.Texture()
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.anisotropy = 4
    tex.userData.shared = true
    if (!normal) tex.colorSpace = T.SRGBColorSpace
    if (typeof document !== 'undefined') {
      const path = (import.meta.env?.BASE_URL || '/') + 'materials/' + key + '.webp'
      pending.push(
        new Promise((resolve) => {
          new T.ImageLoader().load(
            path,
            (image) => {
              tex.image = image
              tex.needsUpdate = true
              resolve()
            },
            undefined,
            () => {
              const fallback = document.createElement('canvas')
              fallback.width = fallback.height = 1
              const ctx = fallback.getContext('2d')
              ctx.fillStyle = normal ? '#8080ff' : '#888888'
              ctx.fillRect(0, 0, 1, 1)
              tex.image = fallback
              tex.needsUpdate = true
              resolve()
            },
          )
        }),
      )
    }
    tiles.set(key, tex)
  }
  return tiles.get(key)
}
export const materialsReady = () => Promise.all(pending)

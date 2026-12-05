import type { Character, Mood } from './design'

const portraits = import.meta.glob<string>('./portraits/*.webp', { eager: true, import: 'default', query: '?url&no-inline' })
const images = new Map<string, Promise<HTMLImageElement>>()
const revision = new WeakMap<HTMLCanvasElement, symbol>()
const SIZE = 140

function bakedPortrait(species: Character['species'], mood: Mood): Promise<HTMLImageElement> {
  const url = portraits[`./portraits/${species}-${mood}.webp`]
  const cached = images.get(url)
  if (cached) return cached
  const image = new Image()
  image.src = url
  const decoded = image.decode().then(() => image).catch((error: unknown) => {
    images.delete(url)
    throw error
  })
  images.set(url, decoded)
  return decoded
}

export async function paintAvatar(canvas: HTMLCanvasElement, character: Character, mood: Mood = 'calm'): Promise<void> {
  const current = Symbol()
  revision.set(canvas, current)
  try {
    const { renderPortrait } = await import('./portrait3d')
    if (revision.get(canvas) !== current) return
    canvas.width = canvas.height = SIZE
    if (renderPortrait(canvas, character, mood)) {
      canvas.dataset.portrait = 'live'
      return
    }
  } catch {
    // Older Android WebViews and devices without a graphics context use a baked 3D portrait.
  }
  const image = await bakedPortrait(character.species, mood)
  if (revision.get(canvas) !== current) return
  canvas.width = canvas.height = SIZE
  canvas.getContext('2d')?.drawImage(image, 0, 0, SIZE, SIZE)
  canvas.dataset.portrait = 'baked'
}

export async function avatarPng(character: Character, mood: Mood = 'calm'): Promise<string> {
  const canvas = document.createElement('canvas')
  await paintAvatar(canvas, character, mood)
  return canvas.toDataURL('image/png')
}

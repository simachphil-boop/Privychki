export const ROOM_LAYERS = ['ambience', 'textile', 'cushion', 'planter', 'art', 'lamp', 'window'] as const
export type RoomLayer = (typeof ROOM_LAYERS)[number]
export type RoomColors = Partial<Record<RoomLayer, string>>

export const ROOM_SWATCHES = [
  '#f6eedb', '#d2bc9e', '#a67b60', '#70473f', '#3d333a', '#d28970',
  '#ad5140', '#e7aa7a', '#ecc06b', '#ac863e', '#c4cc8c', '#839969',
  '#537355', '#819b83', '#497d79', '#9ebfc4', '#537d9c', '#364d76',
  '#39406b', '#8e81b6', '#baa4d0', '#a26791', '#cea1a8', '#91556e',
] as const

export const ROOM_PRESETS: Record<string, RoomColors> = {
  linen: { ambience: '#f6eedb', textile: '#d2bc9e', cushion: '#839969', planter: '#a67b60', art: '#d28970', lamp: '#ecc06b', window: '#9ebfc4' },
  forest: { ambience: '#819b83', textile: '#537355', cushion: '#c4cc8c', planter: '#70473f', art: '#ac863e', lamp: '#e7aa7a', window: '#497d79' },
  dusk: { ambience: '#8e81b6', textile: '#39406b', cushion: '#cea1a8', planter: '#3d333a', art: '#baa4d0', lamp: '#d28970', window: '#364d76' },
  sunset: { ambience: '#e7aa7a', textile: '#ad5140', cushion: '#ecc06b', planter: '#d28970', art: '#91556e', lamp: '#f6eedb', window: '#a26791' },
}

export function readRoomColors(value: unknown): RoomColors {
  if (typeof value !== 'object' || value === null) return {}
  return Object.fromEntries(ROOM_LAYERS.flatMap(layer => {
    const color = (value as Record<string, unknown>)[layer]
    return typeof color === 'string' && ROOM_SWATCHES.some(swatch => swatch === color) ? [[layer, color]] : []
  }))
}

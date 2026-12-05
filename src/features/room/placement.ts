import type { RewardSlot } from '../../store/types'
import type { RoomLayer } from './design'

type Point = readonly [x: number, y: number]
type RoomPlacement = {
  plant: Point
  toy: Point
  tabletop: Point
  light: Point
  rug: Point
  wall: Point
  window: Point
  mascot: Point
}

// Coordinates follow the artwork itself. Furniture and floor positions mark the
// point where a new object touches the surface, and walls/windows mark centers.
const bedroom: RoomPlacement = {
  plant: [75, 77], toy: [30, 66], tabletop: [51, 45], light: [33, 54],
  rug: [60, 74], wall: [41, 28], window: [73, 35], mascot: [56, 83],
}

const layouts: Record<string, RoomPlacement> = {
  studio: {
    plant: [84, 76], toy: [23, 73], tabletop: [37, 46], light: [54, 57],
    rug: [65, 75], wall: [39, 25], window: [76, 35], mascot: [54, 85],
  },
  adobe: {
    plant: [82, 77], toy: [54, 64], tabletop: [76, 75], light: [25, 62],
    rug: [45, 85], wall: [66, 29], window: [86, 39], mascot: [63, 85],
  },
  cabin: {
    plant: [78, 79], toy: [28, 63], tabletop: [64, 71], light: [83, 67],
    rug: [60, 82], wall: [24, 34], window: [72, 36], mascot: [44, 80],
  },
  coast: {
    plant: [78, 79], toy: [25, 64], tabletop: [53, 56], light: [84, 49],
    rug: [51, 83], wall: [18, 30], window: [40, 35], mascot: [39, 85],
  },
  deco: {
    plant: [83, 77], toy: [26, 62], tabletop: [53, 70], light: [83, 61],
    rug: [52, 83], wall: [77, 32], window: [43, 28], mascot: [64, 85],
  },
  greenhouse: {
    plant: [72, 79], toy: [63, 62], tabletop: [51, 66], light: [46, 69],
    rug: [50, 79], wall: [31, 31], window: [51, 31], mascot: [58, 84],
  },
  library: {
    plant: [77, 79], toy: [43, 65], tabletop: [35, 67], light: [22, 72],
    rug: [51, 83], wall: [75, 32], window: [25, 38], mascot: [58, 87],
  },
  loft: {
    plant: [82, 80], toy: [75, 66], tabletop: [55, 66], light: [25, 65],
    rug: [47, 86], wall: [32, 30], window: [75, 32], mascot: [64, 84],
  },
  memphis: {
    plant: [83, 75], toy: [46, 57], tabletop: [52, 67], light: [24, 66],
    rug: [60, 79], wall: [52, 28], window: [76, 33], mascot: [45, 87],
  },
  neon: {
    plant: [77, 75], toy: [72, 67], tabletop: [34, 57], light: [61, 58],
    rug: [54, 79], wall: [71, 23], window: [34, 32], mascot: [43, 84],
  },
  observatory: {
    plant: [22, 80], toy: [34, 69], tabletop: [24, 61], light: [83, 60],
    rug: [56, 82], wall: [23, 34], window: [72, 35], mascot: [41, 86],
  },
  scandi: {
    plant: [70, 82], toy: [32, 61], tabletop: [47, 69], light: [76, 57],
    rug: [48, 82], wall: [28, 31], window: [81, 33], mascot: [59, 85],
  },
  zen: {
    plant: [73, 77], toy: [41, 73], tabletop: [50, 58], light: [25, 65],
    rug: [50, 86], wall: [68, 34], window: [34, 31], mascot: [58, 83],
  },
}

const decorAnchors: Partial<Record<RewardSlot, keyof RoomPlacement>> = {
  plant: 'plant', toy: 'toy', radio: 'tabletop', light: 'light', rug: 'rug', wallArt: 'wall',
}
const layerAnchors: Partial<Record<RoomLayer, keyof RoomPlacement>> = {
  textile: 'rug', cushion: 'toy', planter: 'plant', art: 'wall', lamp: 'light', window: 'window',
}
const layerSlot: Partial<Record<RoomLayer, RewardSlot>> = {
  cushion: 'toy', planter: 'plant', art: 'wallArt', lamp: 'light',
}

export function roomPlacement(theme: string) {
  const anchors = layouts[theme] ?? bedroom
  return {
    mascot: anchors.mascot,
    decor(slot: RewardSlot) {
      const anchor = decorAnchors[slot]
      return anchor ? anchors[anchor] : undefined
    },
    layer(layer: RoomLayer, equipped: Partial<Record<RewardSlot, string>>) {
      const anchor = layerAnchors[layer]
      if (!anchor) return undefined

      const [x, y] = anchors[anchor]
      const slot = layerSlot[layer]
      if (!slot || !equipped[slot]) return anchors[anchor]

      // Place a colored accent next to the equipped piece, toward the middle
      // of the same wall, floor area, or piece of furniture.
      return [x < 50 ? x + 8 : x - 8, y + (layer === 'art' ? 0 : 1)] as const
    },
  }
}

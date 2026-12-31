import type { CareAction, GrowthStageId, IncidentId, KeepsakeId } from '../game/types'

/**
 * Crisp, symmetric retro pixel-art sprite matrices rendered as SVG <rect> grids
 * with `shapeRendering="crispEdges"`.
 *
 * Palette legend:
 *   '.' transparent
 *   'K' dark outline (#231a26)
 *   'B' main body color (theme accent or sick/passed tint)
 *   'L' highlight / cream sheen
 *   'S' soft shade
 *   'E' eye pixel (dark)
 *   'W' eye sparkle / white
 *   'C' rosy cheek
 *   'G' leaf / sprout green
 *   'Y' gold / crown / halo / egg spot
 */
export type PixelGrid = readonly string[]

// 16 x 16
export const EGG_FRAMES: readonly [PixelGrid, PixelGrid] = [
  [
    '................',
    '......KKKK......',
    '....KKLLLLKK....',
    '...KLLBBBBLLK...',
    '..KLBBYYBBBLBK..',
    '..KBBYYYYBBBBK..',
    '.KBBBBYYBBBBBBK.',
    '.KBBLLBBBBBBYYK.',
    '.KBBBBBBCCBBYYK.',
    '.KBBBBBBBBBBBBK.',
    '.KSBBBBBBBBBBSK.',
    '..KSBBBBBBBBSK..',
    '..KSSBBBBBBSSK..',
    '...KKSSSSSSKK...',
    '.....KKKKKK.....',
    '................',
  ],
  [
    '................',
    '................',
    '......KKKK......',
    '....KKLLLLKK....',
    '...KLLBBBBLLK...',
    '..KLBBYYBBBLBK..',
    '..KBBYYYYBBBBK..',
    '.KBBBBYYBBBBBBK.',
    '.KBBLLBBBBBBYYK.',
    '.KBBBBBBCCBBYYK.',
    '.KSBBBBBBBBBBSK.',
    '..KSBBBBBBBBSK..',
    '..KSSBBBBBBSSK..',
    '...KKSSSSSSKK...',
    '.....KKKKKK.....',
    '................',
  ],
]

// 16 x 16 — adorable baby sprout pet with TWO crisp matching eyes
export const SEEDLING_FRAMES: readonly [PixelGrid, PixelGrid] = [
  [
    '.....GG..GG.....',
    '....GGK..KGG....',
    '......KKKK......',
    '....KKLLLLKK....',
    '...KLLBBBBLLK...',
    '..KLBBBBBBBBLK..',
    '..KBBBBBBBBBBK..',
    '..KBBWEBBWEBBK..',
    '..KBBEEBBEEBBK..',
    '..KBCCBBBBCCBK..',
    '..KBBBBKKBBBBK..',
    '...KSBBBBBBSK...',
    '...KSSBBBBSSK...',
    '....KKB..BKK....',
    '...KKK....KKK...',
    '................',
  ],
  [
    '................',
    '.....GG..GG.....',
    '....GGK..KGG....',
    '....KKKKKKKK....',
    '...KLLBBBBLLK...',
    '..KLBBBBBBBBLK..',
    '..KBBBBBBBBBBK..',
    '..KBBWEBBWEBBK..',
    '..KBBEEBBEEBBK..',
    '..KBCCBBBBCCBK..',
    '..KSBBBKKBBBSK..',
    '...KSSBBBBSSK...',
    '....KKK..KKK....',
    '....KBK..KBK....',
    '....KKK..KKK....',
    '................',
  ],
]

// 18 x 18 — cute perked-ear pet with rosy cheeks & stubby paws
export const BLOOM_FRAMES: readonly [PixelGrid, PixelGrid] = [
  [
    '..................',
    '...KKK......KKK...',
    '..KBBBK....KBBBK..',
    '..KBLLK....KLLBK..',
    '..KBBBBKKKKBBBBK..',
    '..KLLBBBBBBBBLLK..',
    '.KLBBBBBBBBBBBBLK.',
    '.KBBBBBBBBBBBBBBK.',
    '.KBBBWEBBBBWEBBBK.',
    '.KBBBEEBBBBEEBBBK.',
    '.KBBCCBBBBBBCCBBK.',
    'KKBBBBBBKKBBBBBBKK',
    'KBBBBBBBBBBBBBBBBK',
    '.KKBSBBBBBBBBSBKK.',
    '...KSBBBBBBBBSK...',
    '...KSSBBBBBBSSK...',
    '....KKK....KKK....',
    '..................',
  ],
  [
    '..................',
    '..................',
    '...KKK......KKK...',
    '..KBBBK....KBBBK..',
    '..KBLLKKKKKKLLBK..',
    '..KLLBBBBBBBBLLK..',
    '.KLBBBBBBBBBBBBLK.',
    '.KBBBBBBBBBBBBBBK.',
    '.KBBBWEBBBBWEBBBK.',
    '.KBBBEEBBBBEEBBBK.',
    '.KBBCCBBBBBBCCBBK.',
    'KKBBBBBBKKBBBBBBKK',
    '.KKBBBBBBBBBBBBKK.',
    '..KKSBBBBBBBBSKK..',
    '...KSSBBBBBBSSK...',
    '....KKKBKKBKKK....',
    '....KKK....KKK....',
    '..................',
  ],
]

// 20 x 20 — radiant evolved pet with floating gold crown & sparkles
export const LUMINARY_FRAMES: readonly [PixelGrid, PixelGrid] = [
  [
    '.......Y.YY.Y.......',
    '..Y...YYYYYYYY...Y..',
    '....KKK.YYYY.KKK....',
    '...KBBBK.KK.KBBBK...',
    '...KBLLKKKKKKLLBK...',
    '...KLLBBBBBBBBLLK...',
    '..KLBBBBBBBBBBBBLK..',
    '..KBBBBBBBBBBBBBBK..',
    '..KBBBWEBBBBWEBBBK..',
    '..KBBBEEBBBBEEBBBK..',
    '..KBBCCBBBBBBCCBBK..',
    '.KKBBBBBBKKBBBBBBKK.',
    '.KBBBBBBYYYYBBBBBBK.',
    '.KBBBSBBKYYKBBSBBBK.',
    '..KKKSBBBBBBBBSKKK..',
    '...KKSSBBBBBBSSKK...',
    '....KSSBBBBBBSSK....',
    '.....KKKBKKBKKK.....',
    '.....KKK....KKK.....',
    '....................',
  ],
  [
    '..Y...YYYYYYYY...Y..',
    '......YY.YY.YY......',
    '....KKK..YY..KKK....',
    '...KBBBK.KK.KBBBK...',
    '...KBLLKKKKKKLLBK...',
    '...KLLBBBBBBBBLLK...',
    '..KLBBBBBBBBBBBBLK..',
    '..KBBBBBBBBBBBBBBK..',
    '..KBBBWEBBBBWEBBBK..',
    '..KBBBEEBBBBEEBBBK..',
    '..KBBCCBBBBBBCCBBK..',
    '.KKBBBBBBKKBBBBBBKK.',
    '.KBBBBBBYYYYBBBBBBK.',
    '..KKBSBBKYYKBBSBKK..',
    '...KKSBBBBBBBBSKK...',
    '....KSSBBBBBBSSK....',
    '.....KKKBKKBKKK.....',
    '.....KKK....KKK.....',
    '....................',
    '....................',
  ],
]

// 18 x 16
export const SLEEPING_FRAMES: readonly [PixelGrid, PixelGrid] = [
  [
    '..................',
    '...KKK......KKK...',
    '..KBBBK....KBBBK..',
    '..KBLLKKKKKKLLBK..',
    '..KLLBBBBBBBBLLK..',
    '.KLBBBBBBBBBBBBLK.',
    '.KBBBBBBBBBBBBBBK.',
    '.KBBKKKBBBBKKKBBK.',
    '.KBBBBBBBBBBBBBBK.',
    '.KBBCCBBBBBBCCBBK.',
    '.KKBBBBBBBBBBBBKK.',
    '..KSBBBBBBBBBBSK..',
    '...KSSBBBBBBSSK...',
    '....KKKKKKKKKK....',
    '..................',
    '..................',
  ],
  [
    '..................',
    '..................',
    '...KKK......KKK...',
    '..KBBBK....KBBBK..',
    '..KBLLKKKKKKLLBK..',
    '.KLLBBBBBBBBBBLLK.',
    '.KBBBBBBBBBBBBBBK.',
    '.KBBKKKBBBBKKKBBK.',
    '.KBBBBBBBBBBBBBBK.',
    '.KBBCCBBBBBBCCBBK.',
    '.KKBBBBBBBBBBBBKK.',
    '..KSBBBBBBBBBBSK..',
    '...KSSBBBBBBSSK...',
    '....KKKKKKKKKK....',
    '..................',
    '..................',
  ],
]

// 18 x 16 — clear X X eyes and frown
export const SICK_GRID: PixelGrid = [
  '..................',
  '...KKK......KKK...',
  '..KBBBK....KBBBK..',
  '..KBLLKKKKKKLLBK..',
  '..KLLBBBBBBBBLLK..',
  '.KLBBBBBBBBBBBBLK.',
  '.KBBK.KBBBBK.KBBK.',
  '.KBBBKBBBBBBKBBBK.',
  '.KBBK.KBBBBK.KBBK.',
  '.KBBBBBBBBBBBBBBK.',
  '.KBBBBBBKKBBBBBBK.',
  '.KKBBBBK..KBBBBKK.',
  '..KSBBBBBBBBBBSK..',
  '...KSSBBBBBBSSK...',
  '....KKK....KKK....',
  '..................',
]

// 16 x 14
export const PASSED_GRID: PixelGrid = [
  '....YYYYYYYY....',
  '...Y........Y...',
  '....YYYYYYYY....',
  '................',
  '....KKKKKKKK....',
  '..KKLLLLLLLLKK..',
  '.KLLWWWWWWWWLLK.',
  '.KLWWKWWWWKWWLK.',
  '.KLWWWKKKKWWWLK.',
  '.KWWWWWWWWWWWWK.',
  '.KWWWWWWWWWWWWK.',
  '.KW.WW.WW.WW.WK.',
  '..K..K.KK.K..K..',
  '................',
]

// 10 x 10
export const POOP_GRID: PixelGrid = [
  '..S...S...',
  '...S...S..',
  '....KK....',
  '...KBBK...',
  '..KBLBBK..',
  '.KBBLLBBK.',
  '.KBBBBBBK.',
  'KBBSSBBBBK',
  'KSBBBBBBSK',
  '.KKKKKKKK.',
]

// 8 x 7
export const ZZZ_GRID: PixelGrid = [
  'YYYY....',
  '..Y.YYY.',
  '.Y...Y..',
  'YYYYYYY.',
  '....YY..',
  '....Y...',
  '....YYY.',
]

export const ACTION_EFFECT_GRIDS: Record<CareAction, PixelGrid> = {
  feed: [
    '...KKKK...',
    '..KWWWWK..',
    '.KWWWWWWK.',
    'KWWKKKKWWK',
    'KWWKGGKWWK',
    'KWWKKKKWWK',
    '.KKKKKKKK.',
  ],
  play: [
    '...Y...',
    '..YYY..',
    'YYYYYYY',
    '.YYYYY.',
    '.YY.YY.',
    'Y.....Y',
  ],
  wash: [
    '.KKK..K.',
    'KWWWK.W.',
    'KWLWK...',
    'KWWWK.KK',
    '.KKK.KWW',
    '......KK',
  ],
  rest: [
    '..YYYY.',
    '.YY....',
    'YY.....',
    'YY.....',
    '.YY....',
    '..YYYY.',
  ],
  medicine: [
    '..KKKK..',
    '..KGGK..',
    'KKKGGKKK',
    'KGGGGGGK',
    'KKKGGKKK',
    '..KGGK..',
    '..KKKK..',
  ],
  cuddle: [
    '.CC.CC.',
    'CCCCCCC',
    'CCCCCCC',
    '.CCCCC.',
    '..CCC..',
    '...C...',
  ],
  explore: [
    '...K...',
    '..KYK..',
    '.KYYYK.',
    'KYYYYYK',
    '.KYYYK.',
    '..KYK..',
    '...K...',
  ],
}

export const WEARABLE_GRIDS: Record<Extract<KeepsakeId, 'star-ribbon' | 'sprout-crown' | 'moon-charm'>, PixelGrid> = {
  'star-ribbon': [
    'CC.Y.CC',
    'CCCYCCC',
    'CC.Y.CC',
  ],
  'sprout-crown': [
    '.GG.GG.',
    'GGKGKGG',
    '...K...',
  ],
  'moon-charm': [
    '.YYY',
    'YY..',
    'YY..',
    '.YYY',
  ],
}

export const ROOM_KEEPSAKE_GRIDS: Record<Extract<KeepsakeId, 'memory-lantern' | 'tiny-garden' | 'dream-mobile'>, PixelGrid> = {
  'memory-lantern': [
    '..KKK..',
    '.K...K.',
    'KKKKKKK',
    'KYYYYYK',
    'KYWWWYK',
    'KYYYYYK',
    'KKKKKKK',
  ],
  'tiny-garden': [
    '.CC..YY.',
    'CCCCYYYY',
    '.GG..GG.',
    '.GG..GG.',
    'KKKKKKKK',
    '.SSSSSS.',
  ],
  'dream-mobile': [
    '...K...',
    'KKKKKKK',
    'K..K..K',
    'Y..K..Y',
    '...Y...',
  ],
}

export const INCIDENT_GRIDS: Record<IncidentId, PixelGrid> = {
  'static-cloud': [
    '..SSSSS..',
    '.SWWWWWS.',
    'SWWWWWWWK',
    'KKKKKKKKK',
    '..Y...Y..',
    '.Y...Y...',
  ],
  'tangled-sprout': [
    '.GG..GG.',
    'G..GG..G',
    '.GG..GG.',
    'G..GG..G',
  ],
  'wandering-signal': [
    '...W...',
    '.W.W.W.',
    'W..Y..W',
    '.W.W.W.',
    '...W...',
  ],
}

export function getPetFrames(stage: GrowthStageId): readonly [PixelGrid, PixelGrid] {
  switch (stage) {
    case 'egg':
      return EGG_FRAMES
    case 'seedling':
      return SEEDLING_FRAMES
    case 'bloom':
      return BLOOM_FRAMES
    case 'luminary':
      return LUMINARY_FRAMES
  }
}

export function getSpriteDimensions(grid: PixelGrid) {
  return {
    width: grid[0]?.length ?? 1,
    height: grid.length,
  }
}

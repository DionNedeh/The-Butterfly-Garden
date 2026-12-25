import { useId } from 'react'
import headwear from '../../assets/millinery.webp'
import accessories from '../../assets/finery.webp'
import auras from '../../assets/orbits.webp'
import type { CreatureStage, OutfitSlot } from '../../types'

const sheets = {
  headwear: { src: headwear, columns: 4 },
  accessory: { src: accessories, columns: 4 },
  aura: { src: auras, columns: 3 },
}

// Offsets are relative to the brim, clasp or orbit centre in the sprite's
// 120 × 110 viewBox. A caterpillar has a wider forehead and a side-on neck.
// Catalog tiles always use the entire cell, independent of the worn fit.
type Fit = [size: number, dy: number, dx?: number, tilt?: number]
type Piece = [slot: OutfitSlot, cell: number, fit: Fit, caterpillar?: Fit]

const pieces: Record<string, Piece> = {
  'sprout-cap': ['headwear', 0, [20, -8], [27, -10]],
  // Turn the garland's arc over when worn so the leaves trail down at the temples.
  'flower-crown': ['headwear', 1, [16.5, -.52, .26, 180], [31.5, -.15, .48, 178]],
  'tiny-tophat': ['headwear', 2, [20, -6.5], [27, -8.5]],
  'acorn-beret': ['headwear', 3, [21, -4.6], [29, -6.3]],
  'star-diadem': ['headwear', 4, [17, -1.95]],
  'moonlit-halo': ['headwear', 5, [26, -8], [32, -11.5]],
  'daisy-bonnet': ['headwear', 6, [26, -.15], [34, .6]],
  'mushroom-cap': ['headwear', 7, [26, -2], [34, -3.2]],
  'fern-tiara': ['headwear', 8, [18, -2.1], [30, -1.8]],
  'dewdrop-circlet': ['headwear', 9, [16, -2.1]],
  'royal-crown': ['headwear', 10, [20, -5.3]],

  'silk-bow': ['accessory', 0, [21, 4], [20, 4, -1]],
  'leaf-scarf': ['accessory', 1, [19.25, 1.75, -1], [25, 5, 2, 24]],
  'dew-pendant': ['accessory', 2, [20, 7], [20, 6, -1]],
  'seed-satchel': ['accessory', 3, [21, 9, -4], [21, 9, -3]],
  'moonstone-charm': ['accessory', 4, [16, 9]],
  'comet-brooch': ['accessory', 5, [23, 5, -3], [23, 5, -4]],
  'pollen-pouch': ['accessory', 6, [18, 10, -4], [18, 10, -3]],
  'petal-collar': ['accessory', 7, [22, 3], [25, 5, 2.25, 55]],
  'acorn-locket': ['accessory', 8, [17, 9.8, 1.35]],
  'starlace-ribbon': ['accessory', 9, [22, 6.5], [21, 6, -1]],
  'celestial-cape': ['accessory', 10, [38, 10.3]],

  'sparkle-aura': ['aura', 0, [120, 0]],
  'petal-swirl': ['aura', 1, [120, 0]],
  'firefly-glow': ['aura', 2, [124, 0]],
  'clover-motes': ['aura', 3, [120, 0]],
  'dandelion-drift': ['aura', 4, [120, 0]],
  'dew-orbit': ['aura', 5, [120, 0]],
  'sun-pollen': ['aura', 6, [120, 0]],
  'aurora-aura': ['aura', 7, [124, 0]],
  'rainbow-trail': ['aura', 8, [68, 30, -26]],
}

/**
 * The painting has the bow under the brim. Reuse its loops and knot on
 * the hatband, tucking the ends into the daisies. Both views use the
 * same composition, in the 192 × 192 coordinates of the painted cell.
 */
function DaisyBonnet({ column, row }: { column: number; row: number }) {
  const id = useId()
  return (
    <svg x={column} y={row} width="1" height="1" viewBox="0 0 192 192">
      <defs>
        <image id={id} href={headwear} x={-192 * column} y={-192 * row} width="768" height="576" />
        <clipPath id={`hat-${id}`}>
          <path d="M0 0H192V146H142V121 Q162 118 169 109
            Q162 110 157 104 Q152 106 148 101 Q144 103 140 100 Q135 103 132 98
            Q126 99 124 95 Q122 92 124 91 L112 93 Q113 99 105 98 Q104 104 96 100
            Q85 103 84 96 Q77 96 77 92 L69 92 Q68 101 60 99 Q58 104 50 103
            Q45 106 39 104 Q35 107 31 105 L25 111 Q29 117 51 121 V146H0Z" />
        </clipPath>
        <clipPath id={`bow-${id}`}>
          <path d="M60 104 Q63 94 92 112 Q97 109 102 112 Q130 95 133 105
            Q135 113 133 124 Q131 130 112 127 L122 140 L112 137 L108 143
            L100 122 H93 L85 143 L80 137 L70 140 L81 127 Q60 130 60 123 Z" />
        </clipPath>
        <clipPath id={`petals-${id}`}>
          <path d="M29 111H53V139H29Z" />
        </clipPath>
        <g id={`edge-${id}`} clipPath={`url(#petals-${id})`}>
          <use href={`#${id}`} />
        </g>
        <radialGradient id={`straw-${id}`} cy=".3" r=".71">
          <stop stopColor="#4b210e" />
          <stop offset=".6" stopColor="#8b481d" />
          <stop offset=".92" stopColor="#e2a351" />
          <stop offset="1" stopColor="#bd7931" />
        </radialGradient>
      </defs>
      {/* Carry the back row of petals across the old ribbon opening. */}
      <use href={`#edge-${id}`} transform="translate(21 1)" />
      <use href={`#edge-${id}`} transform="translate(44 2)" />
      <use href={`#edge-${id}`} transform="translate(149 2) scale(-1 1)" />
      <use href={`#edge-${id}`} transform="translate(172 1) scale(-1 1)" />
      <ellipse cx="96" cy="105" rx="74" ry="24" fill={`url(#straw-${id})`} />
      <path d="M25 111 C42 130 151 130 167 111 M28 107 C52 122 140 122 164 107"
        fill="none" stroke="#ffcf87" strokeWidth="1" strokeDasharray="2 1.5" opacity=".35" />
      <use href={`#${id}`} clipPath={`url(#hat-${id})`} />
      <use href={`#${id}`} clipPath={`url(#bow-${id})`}
        transform="translate(95 65) scale(.76 .7) translate(-96.5 -116)" />
    </svg>
  )
}

/** A decorative illustration in the catalog, or a fitted layer inside a sprite. */
export function OutfitArt({
  itemId,
  worn,
  stage,
}: {
  itemId: string
  worn?: OutfitSlot
  stage?: CreatureStage
}) {
  if (!Object.hasOwn(pieces, itemId)) return null
  const [slot, cell, fit, caterpillar] = pieces[itemId]
  if (worn && worn !== slot) return null
  const [size, dy, dx = 0, tilt] = stage === 'caterpillar' && caterpillar ? caterpillar : fit
  const { src, columns } = sheets[slot]
  const width = worn ? size : 100
  const column = cell % columns
  const row = Math.floor(cell / columns)
  return (
    <svg
      className="outfit-art"
      data-piece={itemId}
      x={worn ? dx - size / 2 : undefined}
      y={worn ? dy - size / 2 : undefined}
      transform={worn && tilt ? `rotate(${tilt} ${dx} ${dy})` : undefined}
      width={width}
      height={width}
      viewBox={`${column} ${row} 1 1`}
      overflow="hidden"
      aria-hidden="true"
      focusable="false"
    >
      {itemId === 'daisy-bonnet'
        ? <DaisyBonnet column={column} row={row} />
        : <image href={src} width={columns} height={3} />}
    </svg>
  )
}

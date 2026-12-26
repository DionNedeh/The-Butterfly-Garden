import { memo, useId, type ReactNode } from 'react'
import { auraMotion } from './auraMotion'
import { OutfitArt } from './OutfitArt'
import { SpriteLayer } from './SpriteFrame'
import type { CreatureStage, OutfitSlot } from '../../types'

export interface OutfitAnchor {
  stage: CreatureStage
  headX: number
  headY: number
  bodyX: number
  bodyY: number
  // The orbit surrounds the whole creature even when its neck is off-centre.
  orbitX: number
  orbitY: number
  orbitScale: number
}

/**
 * Leave the face in front of the underside of a brim, and the front fold
 * of a collar in front of the neck. Each opening follows the actual head
 * including its stroke, relative to the head or chest anchor.
 */
const openings = {
  butterfly: 'M-5.3 4 A5.3 5.7 0 0 1 -3.42 -.35 Q0 -1.05 3.42 -.35 A5.3 5.7 0 0 1 5.3 4 V12 H-5.3 Z',
  caterpillar: 'M-12.4 9 A12.4 12.4 0 0 1 -9 .47 Q0 -1.6 9 .47 A12.4 12.4 0 0 1 12.4 9 V16 H-12.4 Z',
  // The scalloped brim sits lower on the forehead than the smooth caps.
  butterflyBonnet: 'M-5.3 4 A5.3 5.7 0 0 1 -4.4 .82 Q0 .35 4.4 .82 A5.3 5.7 0 0 1 5.3 4 V12 H-5.3 Z',
  caterpillarBonnet: 'M-12.4 9 A12.4 12.4 0 0 1 -10.45 2.33 Q0 .6 10.45 2.33 A12.4 12.4 0 0 1 12.4 9 V16 H-12.4 Z',
  // Keep the blossoms in front, letting the leaf tips curl behind the face.
  butterflyFlowers: 'M-5.3 4 Q-4.6 -.9 0 1.35 Q4.6 -.9 5.3 4 V10 H-5.3 Z',
  caterpillarFlowers: 'M-12.4 9 Q-10 .5 0 3.15 Q10 -.3 12.4 9 V16 H-12.4 Z',
  circlet: 'M-5.3 4 A5.3 5.7 0 0 1 -4.2 .52 H4.2 A5.3 5.7 0 0 1 5.3 4 V12 H-5.3 Z',
  neck: 'M-5.3 -7 H5.3 A5.3 5.7 0 0 1 3.8 -3.03 Q1 -2.05 -3.68 -2.35 L-3.8 -3.03 A5.3 5.7 0 0 1 -5.3 -7 Z',
}

function Wrap({ around, children }: { around: keyof typeof openings; children: ReactNode }) {
  const clipId = `wrap-${useId()}`
  return (
    <>
      <defs>
        <clipPath id={clipId}>
          <path clipRule="evenodd" d={`M-24 -24H24V24H-24Z ${openings[around]}`} />
        </clipPath>
      </defs>
      {around === 'butterfly' && (
        <path d="M-3.42 -.35 Q0 -1.05 3.42 -.35 Q0 1.85 -3.42 -.35" fill="#150805" opacity=".45" />
      )}
      {around === 'caterpillar' && (
        <path d="M-9 .47 Q0 -1.6 9 .47 Q0 3 -9 .47" fill="#462008" opacity=".28" />
      )}
      {around === 'butterflyBonnet' && (
        <path d="M-4.4 .82 Q0 .35 4.4 .82 Q0 1.8 -4.4 .82" fill="#150805" opacity=".45" />
      )}
      {around === 'caterpillarBonnet' && (
        <path d="M-10.45 2.33 Q0 .6 10.45 2.33 Q0 4 -10.45 2.33" fill="#462008" opacity=".28" />
      )}
      {around === 'butterflyFlowers' && (
        <path d="M-4.5 1 Q0 -3 4.5 1 Q0 2 -4.5 1" fill="#150805" opacity=".35" />
      )}
      {around === 'caterpillarFlowers' && (
        <path d="M-10 3 Q0 -4 10 2 Q0 4.6 -10 3" fill="#462008" opacity=".18" />
      )}
      <g clipPath={`url(#${clipId})`}>{children}</g>
    </>
  )
}

type WornProps = { itemId: string; anchor: OutfitAnchor }

function Headwear({ itemId, anchor: { headX, headY, stage } }: WornProps) {
  const brim = itemId === 'mushroom-cap' || itemId === 'acorn-beret'
  const circlet = itemId === 'dewdrop-circlet' || itemId === 'star-diadem' || itemId === 'fern-tiara'
  let opening: keyof typeof openings | undefined
  if (stage === 'butterfly' || stage === 'caterpillar') {
    if (brim) opening = stage
    if (itemId === 'daisy-bonnet') opening = `${stage}Bonnet`
    if (itemId === 'flower-crown') opening = `${stage}Flowers`
  }
  if (circlet && stage === 'butterfly') opening = 'circlet'
  const art = <OutfitArt itemId={itemId} worn="headwear" stage={stage} />
  return (
    <g transform={`translate(${headX} ${headY})`}>
      {opening ? <Wrap around={opening}>{art}</Wrap> : art}
    </g>
  )
}

function Accessory({ itemId, anchor: { bodyX, bodyY, stage } }: WornProps) {
  const collar = itemId === 'leaf-scarf' || itemId === 'petal-collar' || itemId === 'celestial-cape'
  const chain = stage === 'chrysalis' ? 'M-13.5 -3 Q0 8.5 13.5 -3' : 'M-4.7 -.6 Q0 5.8 4.7 -.6'
  const strap = stage === 'caterpillar' ? 'M10 -3 Q3 4 -5 7' : 'M4.4 -1 Q3 4 -6 7'
  const art = <OutfitArt itemId={itemId} worn="accessory" stage={stage} />
  return (
    <g transform={`translate(${bodyX} ${bodyY})`}>
      {itemId === 'dew-pendant' && (stage === 'egg' || stage === 'chrysalis') && (
        <path
          d="M-13.4 -2.7 Q-9 0 -5 1 M13.4 -2.7 Q9 0 5 1"
          fill="none" stroke="#687722" strokeWidth=".85" strokeLinecap="round"
        />
      )}
      {(itemId === 'moonstone-charm' || itemId === 'acorn-locket') && (
        <g fill="none" strokeLinecap="round">
          <path d={chain} stroke="#81401d" strokeWidth="1.15" />
          <path d={chain} stroke="#ffcd60" strokeWidth=".83" />
          <path d={chain} stroke="#fff4b2" strokeWidth=".45" strokeDasharray=".3 1.1" />
        </g>
      )}
      {(itemId === 'seed-satchel' || itemId === 'pollen-pouch') && (
        <g fill="none" strokeLinecap="round">
          <path d={strap} stroke="#713218" strokeWidth="1.95" />
          <path d={strap} stroke="#bd6529" strokeWidth="1.4" />
          <path d={strap} stroke="#ffcb78" strokeWidth=".35" strokeDasharray=".6 1" />
        </g>
      )}
      {stage === 'butterfly' && collar ? <Wrap around="neck">{art}</Wrap> : art}
    </g>
  )
}

/**
 * Renders equipped cosmetics on a creature sprite. The anchor tells the
 * overlay where the head and chest sit inside the parent SVG's viewBox.
 */
export const OutfitOverlay = memo(function OutfitOverlay({
  outfit,
  anchor,
  layer = 'all',
}: {
  outfit: Partial<Record<OutfitSlot, string>>
  anchor: OutfitAnchor
  layer?: 'all' | 'attached' | OutfitSlot
}) {
  const { orbitX, orbitY, orbitScale } = anchor
  const attached = layer === 'attached' || layer === 'all'
  const motion = (layer === 'aura' || layer === 'all') && outfit.aura && auraMotion(outfit.aura)
  return (
    <g className="outfit-overlay" aria-hidden="true">
      {motion && outfit.aura && (
        <g
          className={`aura aura-${motion}`}
          transform={`translate(${orbitX} ${orbitY}) scale(${orbitScale})`}
        >
          <OutfitArt itemId={outfit.aura} worn="aura" />
        </g>
      )}
      {(attached || layer === 'accessory') && outfit.accessory && (
        <Accessory itemId={outfit.accessory} anchor={anchor} />
      )}
      {(attached || layer === 'headwear') && outfit.headwear && (
        <Headwear itemId={outfit.headwear} anchor={anchor} />
      )}
    </g>
  )
})

/** `x% y%` of a point in a viewBox, for a layer's transform-origin. */
function originOf(viewBox: string, x: number, y: number): string {
  const [, , width, height] = viewBox.split(' ').map(Number)
  return `${(x / width) * 100}% ${(y / height) * 100}%`
}

/**
 * The aura on its own sprite layer, turning about the body. The motion is on
 * the layer, not on the art inside it, so it runs on the compositor.
 */
export function AuraLayer({
  viewBox,
  outfit,
  anchor,
}: {
  viewBox: string
  outfit: Partial<Record<OutfitSlot, string>>
  anchor: OutfitAnchor
}) {
  const motion = outfit.aura ? auraMotion(outfit.aura) : undefined
  if (!motion) return null
  // The trail hinges at the butterfly's tail. Rings turn around the body.
  const pivotY = motion === 'rainbow' ? 78 : anchor.orbitY
  return (
    <SpriteLayer
      viewBox={viewBox}
      className={`aura-layer aura-motion-${motion}`}
      style={{ transformOrigin: originOf(viewBox, anchor.orbitX, pivotY) }}
    >
      <OutfitOverlay outfit={outfit} anchor={anchor} layer="aura" />
    </SpriteLayer>
  )
}

import { memo, useId } from 'react'
import perch from '../../assets/perch.svg?no-inline'
import { getSpecies } from '../../lib/progression'
import type { CreatureStage, OutfitSlot } from '../../types'
import { ButterflySprite } from './ButterflySprite'
import { AuraLayer, OutfitOverlay, type OutfitAnchor } from './OutfitOverlay'
import { SpriteFrame, SpriteLayer } from './SpriteFrame'

/**
 * Renders a creature at any life stage. Eggs rest on a leaf, caterpillars
 * inch along a twig, chrysalises hang from a branch, butterflies fly free.
 * Species colors tint every stage so each companion feels like itself
 * from the very first day.
 *
 * Each stage is drawn as layers: the scenery holds still, and the egg,
 * caterpillar or chrysalis moves on a layer of its own, which keeps the
 * motion on the compositor (see `SpriteFrame`).
 */
const VIEW_BOX = '0 0 120 110'

/** Fixed per life stage; literals in the JSX would be new objects each render. */
const EGG_ANCHOR: OutfitAnchor = {
  stage: 'egg',
  headX: 60,
  headY: 30,
  bodyX: 60,
  bodyY: 43,
  orbitX: 60,
  orbitY: 47,
  orbitScale: 0.76,
}
const CATERPILLAR_ANCHOR: OutfitAnchor = {
  stage: 'caterpillar',
  headX: 99,
  headY: 51,
  bodyX: 80,
  bodyY: 57,
  orbitX: 62,
  orbitY: 56,
  orbitScale: 1,
}
const CHRYSALIS_ANCHOR: OutfitAnchor = {
  stage: 'chrysalis',
  headX: 60,
  // The halo circles the silk attachment just below the branch.
  headY: 34,
  bodyX: 60,
  bodyY: 46,
  orbitX: 60,
  orbitY: 59,
  orbitScale: 0.87,
}

/**
 * Memoized. These sprites are large SVG trees -- a garden scene draws up to
 * twelve butterflies, eight flowers and a row of creatures at once -- and the
 * views around them re-render on every keystroke in a rename or plan field.
 * Skipping the subtree needs stable props, which is why the outfit map is
 * built once per view and the anchors are module constants.
 */
export const CreatureSprite = memo(function CreatureSprite({
  speciesId,
  stage,
  label,
  size = 96,
  outfit = {},
  className = '',
}: {
  speciesId: string
  stage: CreatureStage
  label?: string
  size?: number
  outfit?: Partial<Record<OutfitSlot, string>>
  className?: string
}) {
  const shade = `shell-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const definition = getSpecies(speciesId)
  const primary = definition?.wingColors[0] ?? '#e87832'
  const secondary = definition?.wingColors[1] ?? '#27231f'
  const name = label ?? definition?.commonName ?? 'Garden friend'

  if (stage === 'butterfly') {
    return (
      <ButterflySprite
        speciesId={speciesId}
        label={name}
        size={size}
        outfit={outfit}
        className={className}
      />
    )
  }

  if (stage === 'egg') {
    return (
      <SpriteFrame
        width={size}
        height={size * (110 / 120)}
        className={`creature-sprite egg-sprite ${className}`}
        label={`${name} egg`}
      >
        <SpriteLayer viewBox={VIEW_BOX}>
          <defs>
            <linearGradient id={shade} x1=".2" x2=".8" y2="1">
              <stop stopColor="#d5eb69" />
              <stop offset=".5" stopColor="#82ad35" />
              <stop offset="1" stopColor="#216143" />
            </linearGradient>
          </defs>
          <path
            d="M14 78 C20 52 48 40 96 46 C96 74 70 94 38 92 C26 91 17 86 14 78 Z"
            fill={`url(#${shade})`}
            stroke="#4c7040"
            strokeWidth="2"
          />
          <path
            d="M18 77 C40 68 68 58 92 49"
            stroke="#e2ee85"
            strokeWidth="1.6"
            fill="none"
          />
          {[
            'M36 70 Q35 62 44 55 M48 66 58 50',
            'M32 73 Q44 82 51 80 M49 65 Q61 73 74 70',
            'M68 58 Q73 61 88 59',
          ].map((d) => (
            <path key={d} d={d} stroke="#d8e781" strokeWidth="1" fill="none" />
          ))}
        </SpriteLayer>
        <AuraLayer viewBox={VIEW_BOX} outfit={outfit} anchor={EGG_ANCHOR} />
        {/* the egg */}
        <SpriteLayer viewBox={VIEW_BOX} className="egg-wobble">
          <ellipse
            cx="60"
            cy="47"
            rx="14"
            ry="17"
            fill="#f7f0dc"
            stroke="#cbb98e"
            strokeWidth="1.6"
          />
          <ellipse
            cx="60"
            cy="47"
            rx="14"
            ry="17"
            fill={primary}
            opacity="0.18"
          />
          {/* ridges */}
          {[-8, -4, 0, 4, 8].map((dx) => (
            <path
              key={dx}
              d={`M${60 + dx} 31 C${60 + dx * 1.35} 42 ${60 + dx * 1.35} 54 ${60 + dx} 63`}
              stroke="#d9c9a2"
              strokeWidth="0.9"
              fill="none"
            />
          ))}
          <ellipse
            cx="55"
            cy="39"
            rx="3.4"
            ry="5"
            fill="#fffdf4"
            opacity="0.8"
          />
          <circle cx="60" cy="47" r="2.6" fill={secondary} opacity="0.35" />
          <OutfitOverlay outfit={outfit} anchor={EGG_ANCHOR} layer="attached" />
        </SpriteLayer>
      </SpriteFrame>
    )
  }

  if (stage === 'caterpillar') {
    const hat = outfit.headwear && outfit.headwear !== 'moonlit-halo'
    const segments = [
      { cx: 88, cy: 66, r: 9 },
      { cx: 76, cy: 62, r: 10 },
      { cx: 63, cy: 60, r: 10.5 },
      { cx: 50, cy: 61, r: 10.5 },
      { cx: 38, cy: 64, r: 10 },
      { cx: 27, cy: 68, r: 9 },
    ]
    return (
      <SpriteFrame
        width={size}
        height={size * (110 / 120)}
        className={`creature-sprite caterpillar-sprite ${className}`}
        label={`${name} caterpillar`}
      >
        <SpriteLayer viewBox={VIEW_BOX}>
          <image href={perch} width="120" height="110" />
        </SpriteLayer>
        {/* Leave the face and hat clear as the orbit crosses the head. */}
        <AuraLayer viewBox={VIEW_BOX} outfit={outfit} anchor={CATERPILLAR_ANCHOR} />
        <SpriteLayer viewBox={VIEW_BOX} className="caterpillar-inch">
          <defs>
            <radialGradient id={shade} cx=".35" cy=".22" r=".75">
              <stop stopColor="#fff2a4" />
              <stop offset=".52" stopColor={primary} />
              <stop offset="1" stopColor={secondary} />
            </radialGradient>
          </defs>
          {/* Each curved stripe follows a segment, leaving the face clear. */}
          {segments.map(({ cx, cy, r }) => (
            <g key={cx} transform={`translate(${cx} ${cy}) scale(${r / 10})`}>
              <path d="M-4 6 -5 13 -7 13 M3 6 3 13 1 13" stroke="#392218" strokeWidth="2" strokeLinecap="round" fill="none" />
              <circle r="10" fill={`url(#${shade})`} stroke="#40271d" strokeWidth=".9" />
              <path d="M-3-9 Q6-2-2 9" fill="none" stroke="#332424" strokeWidth="4.5" />
              <path d="M-3-9 Q6-2-2 9" fill="none" stroke="#fff5c9" strokeWidth="1.75" />
              <path d="M2-9 Q11-2 3 8" fill="none" stroke="#392218" strokeWidth="1.6" />
              <circle cx="-4" cy="2" r="1.3" fill="#fff3b5" />
            </g>
          ))}
          {/* Shoulder pieces slip behind the cheek as the caterpillar inches. */}
          {outfit.accessory && (
            <OutfitOverlay outfit={outfit} anchor={CATERPILLAR_ANCHOR} layer="accessory" />
          )}
          {/* Fan the antennae around a hat. Their roots stay behind the forehead. */}
          <path
            d={hat
              ? 'M94 51 Q91 37 83 33 M102 50 Q106 35 114 31'
              : 'M94 51 C92 45 90 42 87 40 M102 50 C103 45 105 41 108 39'}
            stroke={secondary}
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx={hat ? 83 : 87} cy={hat ? 33 : 40} r="1.6" fill={secondary} />
          <circle cx={hat ? 114 : 108} cy={hat ? 31 : 39} r="1.6" fill={secondary} />
          {/* head */}
          <circle
            cx="99"
            cy="60"
            r="11.6"
            fill={`url(#${shade})`}
            stroke={secondary}
            strokeWidth="1.6"
          />
          <circle cx="99" cy="60" r="10.8" fill={primary} opacity=".68" />
          <path d="M92 53Q97 48 103 51" stroke="#ffe8a9" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          <ellipse cx="92" cy="62" rx="2.4" ry="1.6" fill="#ef7852" />
          <ellipse cx="106" cy="62" rx="2.4" ry="1.6" fill="#ef7852" />
          {/* two eyes for a friendly, forward-tilted face */}
          <circle cx="95" cy="57.4" r="2.5" fill="#2b2118" />
          <circle cx="95.7" cy="56.7" r="0.7" fill="#fdf8ea" />
          <circle cx="103" cy="57" r="2.5" fill="#2b2118" />
          <circle cx="103.7" cy="56.3" r="0.7" fill="#fdf8ea" />
          <path
            d="M95 64 Q99 67 103 64"
            stroke="#2b2118"
            strokeWidth="1.4"
            fill="none"
            strokeLinecap="round"
          />
          {outfit.headwear && (
            <OutfitOverlay outfit={outfit} anchor={CATERPILLAR_ANCHOR} layer="headwear" />
          )}
        </SpriteLayer>
      </SpriteFrame>
    )
  }

  // chrysalis
  return (
    <SpriteFrame
      width={size}
      height={size * (110 / 120)}
      className={`creature-sprite chrysalis-sprite ${className}`}
      label={`${name} chrysalis`}
    >
      <SpriteLayer viewBox={VIEW_BOX}>
        <image href={perch} width="120" height="110" transform="translate(0 93) scale(1 -1)" />
      </SpriteLayer>
      <AuraLayer viewBox={VIEW_BOX} outfit={outfit} anchor={CHRYSALIS_ANCHOR} />
      <SpriteLayer viewBox={VIEW_BOX} className="chrysalis-sway">
        {/* silk pad + cremaster */}
        <path d="M60 14 L60 26" stroke="#cbb98e" strokeWidth="2.4" />
        <circle cx="60" cy="15" r="3" fill="#e4d6b0" />
        <defs>
          <linearGradient id={shade}>
            <stop stopColor="#276f54" />
            <stop offset=".32" stopColor="#daee8b" />
            <stop offset=".64" stopColor="#85c76e" />
            <stop offset="1" stopColor="#21694c" />
          </linearGradient>
        </defs>
        <path
          d="M60 26 C50 30 46 40 46 52 C46 70 52 84 60 90 C68 84 74 70 74 52 C74 40 70 30 60 26 Z"
          fill={`url(#${shade})`}
          stroke="#255d40"
          strokeWidth="1.15"
        />
        <path
          d="M60 26 C50 30 46 40 46 52 C46 70 52 84 60 90 C68 84 74 70 74 52 C74 40 70 30 60 26 Z"
          fill={primary}
          opacity="0.14"
        />
        {/* sculpted ridges */}
        <path
          d="M48 44 C56 40 64 40 72 44"
          stroke="#5f8a4f"
          strokeWidth="1.2"
          fill="none"
        />
        <path
          d="M47 52 C56 48 64 48 73 52"
          stroke="#5f8a4f"
          strokeWidth="1.2"
          fill="none"
        />
        <path
          d="M49 62 C56 58 64 58 71 62"
          stroke="#5f8a4f"
          strokeWidth="1"
          fill="none"
        />
        {/* the monarch-style gold crown dots */}
        {[50, 54.5, 59, 63.5, 68].map((x) => (
          <circle
            key={x}
            cx={x}
            cy={40}
            r="1.4"
            fill="#e7b445"
            stroke="#a87716"
            strokeWidth="0.5"
          />
        ))}
        <ellipse cx="54" cy="50" rx="3" ry="9" fill="#fffdf4" opacity="0.35" />
        <OutfitOverlay
          outfit={outfit}
          anchor={CHRYSALIS_ANCHOR}
          layer="attached"
        />
      </SpriteLayer>
    </SpriteFrame>
  )
})

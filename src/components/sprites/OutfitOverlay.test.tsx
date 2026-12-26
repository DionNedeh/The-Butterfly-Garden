import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { shopItems } from '../../data/shopItems'
import { auraMotion } from './auraMotion'
import { OutfitOverlay, type OutfitAnchor } from './OutfitOverlay'
import type { OutfitSlot } from '../../types'

const anchor: OutfitAnchor = {
  stage: 'butterfly',
  headX: 0,
  headY: -10,
  bodyX: 0,
  bodyY: 4,
  orbitX: 0,
  orbitY: 0,
  orbitScale: 1,
}

const cosmetics = shopItems.filter((item) => item.kind === 'cosmetic')

function drawn(slot: OutfitSlot, itemId: string) {
  const { container } = render(
    <svg>
      <OutfitOverlay outfit={{ [slot]: itemId }} anchor={anchor} />
    </svg>,
  )
  const overlay = container.querySelector('.outfit-overlay')
  return overlay?.querySelectorAll('.outfit-art image[href]').length ?? 0
}

describe('every equippable cosmetic draws something', () => {
  it('has a catalog worth checking', () => {
    expect(cosmetics.length).toBeGreaterThan(0)
  })

  // A catalog entry without a matching painting would equip invisibly.
  it.each(cosmetics.map((item) => [item.id, item.slot] as const))(
    'draws %s',
    (itemId, slot) => {
      expect(slot).toBeDefined()
      expect(drawn(slot as OutfitSlot, itemId)).toBeGreaterThan(0)
    },
  )

  it('draws nothing for an id that is not in the catalog', () => {
    // The negative case, so the check above is known to be able to fail.
    expect(drawn('headwear', 'not-a-real-item')).toBe(0)
    expect(drawn('headwear', 'toString')).toBe(0)
    expect(drawn('headwear', 'silk-bow')).toBe(0)
  })

  it('gives every piece its own cell inside its sheet', () => {
    const { container } = render(
      <svg>
        {cosmetics.map(({ id, slot }) => (
          <OutfitOverlay key={id} outfit={{ [slot!]: id }} anchor={anchor} />
        ))}
      </svg>,
    )
    const cells = [...container.querySelectorAll('.outfit-art')].map((tile) => {
      const sheet = tile.querySelector('image')!
      const [x, y, w, h] = tile.getAttribute('viewBox')!.split(' ').map(Number)
      expect([w, h]).toEqual([1, 1])
      expect(x).toBeGreaterThanOrEqual(0)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(x + w).toBeLessThanOrEqual(Number(sheet.getAttribute('width')))
      expect(y + h).toBeLessThanOrEqual(Number(sheet.getAttribute('height')))
      return [sheet.getAttribute('href'), x, y].join(':')
    })
    expect(new Set(cells).size).toBe(cosmetics.length)
  })
})

describe('aura motion', () => {
  const auras = cosmetics.filter((item) => item.slot === 'aura')

  it.each(auras.map((item) => item.id))(
    '%s says how it moves, and its art carries the same class',
    (itemId) => {
      const motion = auraMotion(itemId)
      expect(motion).toBeDefined()
      const { container } = render(
        <svg>
          <OutfitOverlay outfit={{ aura: itemId }} anchor={anchor} />
        </svg>,
      )
      expect(container.querySelector(`.aura.aura-${motion}`)).not.toBeNull()
    },
  )

  it('does not mistake an inherited property for an aura', () => {
    expect(auraMotion('toString')).toBeUndefined()
    expect(auraMotion('not-a-real-aura')).toBeUndefined()
  })
})

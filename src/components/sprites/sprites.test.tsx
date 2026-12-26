import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { shopItems } from '../../data/shopItems'
import type { CreatureStage } from '../../types'
import { ButterflySprite } from './ButterflySprite'
import { CreatureSprite } from './CreatureSprite'
import { FlowerSprite } from './FlowerSprite'

function duplicateIds(root: ParentNode): string[] {
  const seen = new Map<string, number>()
  for (const element of root.querySelectorAll('[id]')) {
    seen.set(element.id, (seen.get(element.id) ?? 0) + 1)
  }
  return [...seen.entries()].filter(([, count]) => count > 1).map(([id]) => id)
}

function openingFor(sprite: Element, itemId: string) {
  const art = sprite.querySelector(`[data-piece="${itemId}"]`)
  const ref = art?.closest('[clip-path]')?.getAttribute('clip-path')
  const clipId = /^url\(#(.+)\)$/.exec(ref ?? '')?.[1]
  return sprite.querySelector(`clipPath[id="${clipId}"] path`)?.getAttribute('d')
}

describe('worn outfits', () => {
  it.each(['egg', 'caterpillar', 'chrysalis', 'butterfly'] as const)(
    'draws each eligible piece once on the %s, with the layer that moves it',
    (stage) => {
      const items = shopItems.filter((item) => item.kind === 'cosmetic' && item.stages?.includes(stage))
      expect(items.length).toBeGreaterThan(0)
      const { container, rerender } = render(<CreatureSprite stage={stage} speciesId="monarch" />)
      for (const { id, slot } of items) {
        rerender(<CreatureSprite stage={stage} speciesId="monarch" outfit={{ [slot!]: id }} />)
        const art = container.querySelectorAll('.sprite-frame [data-piece]')
        expect(art, id).toHaveLength(1)
        expect(art[0]).toHaveAttribute('data-piece', id)
        const layer = art[0].closest('.sprite-layer')!
        expect(layer.classList.contains('aura-layer'), id).toBe(slot === 'aura')
        if (slot !== 'aura') expect(layer).toBe(container.querySelector('.sprite-layer:last-child'))
      }
    },
  )

  it.each(['mushroom-cap', 'acorn-beret', 'daisy-bonnet', 'flower-crown'])('fits %s to each face', (headwear) => {
    const outfit = { headwear, accessory: 'leaf-scarf' }
    const { container } = render(
      <>
        <ButterflySprite speciesId="monarch" outfit={outfit} />
        <ButterflySprite speciesId="blue-morpho" outfit={outfit} />
        <CreatureSprite speciesId="monarch" stage="caterpillar" outfit={outfit} />
      </>,
    )
    expect(duplicateIds(container)).toEqual([])
    for (const sprite of container.querySelectorAll('.butterfly-sprite')) {
      for (const id of Object.values(outfit)) expect(openingFor(sprite, id)).toBeTruthy()
    }
    const larva = container.querySelector('.caterpillar-inch')!
    const hat = larva.querySelector(`[data-piece="${headwear}"]`)!
    const scarf = larva.querySelector('[data-piece="leaf-scarf"]')!
    expect(openingFor(larva, headwear)).toBeTruthy()
    expect(scarf.closest('[clip-path]')).toBeNull()
    const butterfly = container.querySelector('.butterfly-sprite')!
    expect(openingFor(larva, headwear)).not.toBe(openingFor(butterfly, headwear))
    const cheek = larva.querySelector('ellipse')!
    expect(scarf.compareDocumentPosition(cheek) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(cheek.compareDocumentPosition(hat) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it.each(['star-diadem', 'fern-tiara', 'dewdrop-circlet'])('tucks the back of %s behind the head', (headwear) => {
    const { container } = render(<ButterflySprite speciesId="monarch" outfit={{ headwear }} />)
    expect(openingFor(container, headwear)).toBeTruthy()
  })
})

describe('sprite ids', () => {
  it('keeps every gradient, clip path and pattern unique across butterflies', () => {
    // A dozen butterflies fly in the garden at once; a shared literal id would
    // make url(#…) resolve to whichever copy happened to render first.
    const { container } = render(
      <>
        {Array.from({ length: 12 }, (_, index) => (
          <ButterflySprite key={index} speciesId="blue-morpho" label={`Butterfly ${index}`} />
        ))}
      </>,
    )
    expect(duplicateIds(container)).toEqual([])
  })

  it('keeps flower pattern ids unique across a full garden', () => {
    const { container } = render(
      <>
        {Array.from({ length: 8 }, (_, index) => (
          <FlowerSprite key={index} plantId="coneflower" growth={3} />
        ))}
      </>,
    )
    expect(duplicateIds(container)).toEqual([])
  })

  it('resolves each life stage’s shading inside its own sprite', () => {
    const stages: CreatureStage[] = ['egg', 'caterpillar', 'chrysalis', 'butterfly']
    for (const stage of stages) {
      const { container, unmount } = render(<CreatureSprite speciesId="blue-morpho" stage={stage} />)
      const fills = container.querySelectorAll('[fill^="url(#"]')
      expect(fills.length).toBeGreaterThan(0)
      for (const fill of fills) {
        const fragment = fill.getAttribute('fill')!.slice(4, -1)
        expect(container.querySelector(fragment)).not.toBeNull()
      }
      unmount()
    }
  })

  it('keeps ids unique when several life stages share the page', () => {
    const stages: CreatureStage[] = ['egg', 'caterpillar', 'chrysalis', 'butterfly']
    const { container } = render(
      <>
        {stages.map((stage) => (
          <CreatureSprite key={stage} speciesId="monarch" stage={stage} />
        ))}
      </>,
    )
    expect(duplicateIds(container)).toEqual([])
  })
})

describe('outfit auras', () => {
  it.each(['egg', 'caterpillar', 'chrysalis'] as const)(
    'keeps moving effects behind the dressed %s',
    (stage) => {
      const { container } = render(
        <CreatureSprite
          speciesId="monarch"
          stage={stage}
          outfit={{ aura: 'firefly-glow', accessory: 'silk-bow' }}
        />,
      )
      const layer = container.querySelector('.aura-layer')
      expect(layer?.querySelector('[data-piece="firefly-glow"]')).not.toBeNull()
      expect(layer?.nextElementSibling?.querySelector('[data-piece="silk-bow"]')).toBeTruthy()
    },
  )

  it('keeps the aurora painting self-contained on each sprite layer', () => {
    const stages: CreatureStage[] = ['egg', 'caterpillar', 'chrysalis', 'butterfly']
    for (const stage of stages) {
      const { container, unmount } = render(
        <CreatureSprite
          speciesId="monarch"
          stage={stage}
          outfit={{ aura: 'aurora-aura' }}
        />,
      )
      const ring = container.querySelector('.aura-motion-aurora .aura-aurora image')
      expect(ring?.getAttribute('href')).toContain('orbits.webp')
      unmount()
    }
  })
})

describe('sprite layers', () => {
  /** The classes the stylesheet animates. Each must sit on a layer. */
  const MOVING = [
    '.wing',
    '.plant-sway',
    '.egg-wobble',
    '.caterpillar-inch',
    '.chrysalis-sway',
    '.aura-layer',
  ].join(', ')

  function expectMotionOnLayers(container: HTMLElement) {
    const moving = [...container.querySelectorAll(MOVING)]
    expect(moving.length).toBeGreaterThan(0)
    for (const element of moving) {
      // Chromium animates a layer on the compositor, but an element inside
      // an SVG on the main thread, with a layout every frame.
      expect(element.tagName.toLowerCase()).toBe('svg')
      expect(element.classList.contains('sprite-layer')).toBe(true)
      expect(element.parentElement?.classList.contains('sprite-frame')).toBe(true)
    }
  }

  it('animates a butterfly only through its layers', () => {
    const { container } = render(
      <ButterflySprite
        speciesId="monarch"
        outfit={{ aura: 'sparkle-aura', headwear: 'flower-crown', accessory: 'silk-bow' }}
      />,
    )
    expectMotionOnLayers(container)
    expect(container.querySelectorAll('.wing')).toHaveLength(2)
  })

  it('animates every life stage and plant only through layers', () => {
    const stages: CreatureStage[] = ['egg', 'caterpillar', 'chrysalis']
    for (const stage of stages) {
      const { container, unmount } = render(
        <CreatureSprite speciesId="monarch" stage={stage} outfit={{ aura: 'firefly-glow' }} />,
      )
      expectMotionOnLayers(container)
      unmount()
    }
    for (const growth of [0, 1, 2, 3]) {
      const { container, unmount } = render(<FlowerSprite plantId="aster" growth={growth} />)
      expectMotionOnLayers(container)
      unmount()
    }
  })

  it('passes the aura over the wings but behind the antennae, body and clothing', () => {
    const { container } = render(
      <ButterflySprite
        speciesId="monarch"
        outfit={{ aura: 'sparkle-aura', headwear: 'flower-crown' }}
      />,
    )
    const layers = [...container.querySelectorAll('.sprite-frame > .sprite-layer')]
    expect(layers.map((layer) => layer.getAttribute('class'))).toEqual([
      'sprite-layer wing wing-left',
      'sprite-layer wing wing-right',
      'sprite-layer aura-layer aura-motion-sparkle',
      'sprite-layer ',
    ])
    expect(layers[3].querySelector('image')?.getAttribute('href')).toContain('thorax.svg')
    expect(layers[3].querySelector('.outfit-overlay')).not.toBeNull()
  })

  it('names a creature and hides a flower from assistive technology', () => {
    const { getByRole, container } = render(
      <>
        <CreatureSprite speciesId="monarch" stage="egg" label="Sunny" />
        <FlowerSprite plantId="aster" growth={3} />
      </>,
    )
    expect(getByRole('img', { name: 'Sunny egg' })).toBeTruthy()
    expect(container.querySelector('.flower-sprite')?.getAttribute('aria-hidden')).toBe('true')
    for (const layer of container.querySelectorAll('.sprite-layer')) {
      expect(layer.getAttribute('aria-hidden')).toBe('true')
    }
  })
})

describe('every plant at every stage', () => {
  it('draws something for each plant in the catalogue, at each growth', async () => {
    const { plants } = await import('../../data/content')
    for (const plant of plants) {
      for (const growth of [0, 1, 2, 3]) {
        const { container, unmount } = render(<FlowerSprite plantId={plant.id} growth={growth} />)
        const layer = container.querySelector('.plant-sway')
        const shapes = layer?.querySelectorAll('path, circle, ellipse, rect').length ?? 0
        expect(`${plant.id}@${growth}: ${shapes > 0}`).toBe(
          `${plant.id}@${growth}: true`,
        )
        unmount()
      }
    }
  })

  it('draws an unknown plant rather than nothing', () => {
    const { container } = render(<FlowerSprite plantId="not-a-plant" growth={3} />)
    expect(container.querySelector('.plant-sway path, .plant-sway circle')).not.toBeNull()
  })
})

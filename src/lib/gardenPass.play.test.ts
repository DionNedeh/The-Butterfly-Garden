import { afterEach, describe, expect, it, vi } from 'vitest'
import { createEmptyState, createInitialState } from './progression'
import type { AppState } from '../types'
import type { PassStatus } from './playBilling'

vi.mock('./playBilling', () => ({
  getPassStatus: vi.fn(),
  onPassStatusChange: vi.fn(() => () => undefined),
}))

/** Fresh modules, so each test starts from "checking". */
async function load() {
  vi.resetModules()
  const pass = await import('./gardenPass')
  const entitlement = await import('./passEntitlement')
  return { ...pass, ...entitlement }
}

const status = (state: 'unasked' | 'active' | 'pending' | 'suspended' | 'inactive' | 'unavailable' | 'unconfigured') =>
  ({ state, fromCache: false, lapsed: false }) as const

describe('the Garden Pass in the Android app', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('answers to Google Play, never to the preview', async () => {
    vi.stubEnv('VITE_PLATFORM', 'android')
    const { releasePassProvider, playProvider } = await load()
    expect(releasePassProvider()).toBe(playProvider)
    vi.stubEnv('VITE_GARDEN_PASS_PREVIEW', 'on')
    expect(releasePassProvider()).toBe(playProvider)
  })

  it('stays in the preview in the PWA', async () => {
    const { releasePassProvider, previewProvider } = await load()
    expect(releasePassProvider()).toBe(previewProvider)
  })

  it('opens only while Play says the Pass is active', async () => {
    vi.stubEnv('VITE_PLATFORM', 'android')
    const { gardenPassAccess, setPassStatus } = await load()
    expect(gardenPassAccess('pass-cosmetics').allowed).toBe(false)
    for (const closed of ['unasked', 'pending', 'suspended', 'inactive', 'unavailable', 'unconfigured'] as const) {
      setPassStatus(status(closed))
      expect(gardenPassAccess('pass-cosmetics').allowed).toBe(false)
      expect(gardenPassAccess('custom-backdrops').allowed).toBe(false)
    }
    setPassStatus(status('active'))
    for (const feature of ['pass-cosmetics', 'pass-backdrops', 'custom-backdrops'] as const) {
      const access = gardenPassAccess(feature)
      expect(access.allowed).toBe(true)
      expect(access.source).toBe('verified-provider')
    }
    setPassStatus(status('inactive'))
    expect(gardenPassAccess('pass-backdrops').allowed).toBe(false)
  })

  it('cannot be opened by anything written into a garden', async () => {
    vi.stubEnv('VITE_PLATFORM', 'android')
    const { gardenPassAccess, canWearItem } = await load()
    const forged = {
      ...createEmptyState(),
      ownedItemIds: ['royal-crown'],
      subscription: { active: true },
      gardenPass: { allowed: true, source: 'verified-provider' },
    } as unknown as AppState
    expect(gardenPassAccess('pass-cosmetics').allowed).toBe(false)
    // Even "owning" a Pass item does not make it wearable without the Pass.
    expect(
      canWearItem(forged.ownedItemIds, { id: 'royal-crown', premium: true }),
    ).toBe(false)
  })

  it('restores every paid outfit, scene and image slot without granting permanent ownership', async () => {
    vi.stubEnv('VITE_PLATFORM', 'android')
    const { setPassStatus, hasGardenPassFeature } = await load()
    const { shopItems } = await import('../data/shopItems')
    const { buyShopItem, equipOutfitItem, visibleOutfitFor } = await import('./wardrobe')
    const { effectiveBackdropId, gardenBackdrops, DEFAULT_BACKDROP_ID } = await import('./appearance')
    const { activeCustomBackdrop, CUSTOM_BACKDROP_SLOTS, DEFAULT_CROP } = await import('./customBackdrops')
    const garden = createInitialState('Tester', 'Test Garden')
    if (!garden.profile) throw new Error('Missing profile')
    garden.creatures[0].stage = 'butterfly'
    const outfits = shopItems.filter((item) => item.premium)
    const scenes = gardenBackdrops.filter((scene) => scene.unlock.kind === 'pass')
    expect(outfits.map((item) => item.id)).toEqual(['royal-crown', 'aurora-aura', 'rainbow-trail', 'celestial-cape'])
    expect(scenes.map((scene) => scene.id)).toEqual(['twilight-orchard', 'cloud-garden'])
    expect(CUSTOM_BACKDROP_SLOTS).toBe(3)
    const { createdAt } = garden.profile
    garden.customBackdrops = Array.from({ length: CUSTOM_BACKDROP_SLOTS }, (_, i) => ({
      id: String(i), name: String(i), createdAt, updatedAt: createdAt,
      mimeType: 'image/webp', width: 1, height: 1, byteLength: 1, imageData: 'YQ==', crop: DEFAULT_CROP,
    }))
    setPassStatus(status('active'))
    const equipped = outfits.map((item) => {
      expect(buyShopItem(garden, item.id).outcome).toEqual({ kind: 'unavailable', reason: 'pass' })
      return equipOutfitItem(garden, garden.creatures[0].id, item.id).creatures[0]
    })
    for (const state of ['active', 'suspended', 'pending', 'inactive', 'unconfigured', 'active'] as const) {
      setPassStatus(status(state))
      const allowed = state === 'active'
      for (const [index, creature] of equipped.entries()) {
        expect(Object.values(visibleOutfitFor(creature))).toEqual(allowed ? [outfits[index].id] : [])
      }
      for (const { id } of scenes) {
        expect(effectiveBackdropId({ ...garden.profile, selectedBackdropId: id })).toBe(allowed ? id : DEFAULT_BACKDROP_ID)
      }
      for (const image of garden.customBackdrops) {
        garden.profile.selectedCustomBackdropId = image.id
        expect(activeCustomBackdrop(garden, hasGardenPassFeature('custom-backdrops'))).toBe(allowed ? image : undefined)
      }
    }
  })

  it('tells subscribers when Play changes its answer', async () => {
    vi.stubEnv('VITE_PLATFORM', 'android')
    const { subscribeToPassStatus, setPassStatus, passStatus } = await load()
    const listener = vi.fn()
    const stop = subscribeToPassStatus(listener)
    setPassStatus(status('active'))
    setPassStatus(status('active'))
    expect(listener).toHaveBeenCalledOnce()
    expect(passStatus().state).toBe('active')
    stop()
    setPassStatus(status('inactive'))
    expect(listener).toHaveBeenCalledOnce()
  })

  it('on start, lets the native side decide whether to ask, then follows changes', async () => {
    vi.stubEnv('VITE_PLATFORM', 'android')
    const { trackPassStatus, passStatus } = await load()
    const playBilling = await import('./playBilling')
    vi.mocked(playBilling.getPassStatus).mockResolvedValueOnce(status('active'))
    let push: ((next: ReturnType<typeof status>) => void) | undefined
    vi.mocked(playBilling.onPassStatusChange).mockImplementationOnce((handler) => {
      push = handler
      return () => undefined
    })
    trackPassStatus()
    // Start-up never forces Play to be asked; the native side asks only
    // for a subscription this device is following.
    expect(playBilling.getPassStatus).toHaveBeenCalledWith({ ask: false })
    await vi.waitFor(() => expect(passStatus().state).toBe('active'))
    push?.(status('suspended'))
    expect(passStatus().state).toBe('suspended')
  })

  it('holds the one-time content packs Play verified, apart from the Pass', async () => {
    vi.stubEnv('VITE_PLATFORM', 'android')
    const { gardenPassAccess, passStatus, setPassStatus, subscribeToPassStatus } = await load()
    expect(passStatus().packs).toBeUndefined()
    const listener = vi.fn()
    subscribeToPassStatus(listener)
    setPassStatus({ state: 'unasked', fromCache: false, lapsed: false, packs: ['pack_meadow'] })
    expect(listener).toHaveBeenCalledOnce()
    expect(passStatus().packs).toEqual(['pack_meadow'])
    // A pack is kept for good; it never opens the Pass.
    expect(gardenPassAccess('pass-cosmetics').allowed).toBe(false)
    // The same packs again changes nothing; a new one, or none, does.
    setPassStatus({ state: 'unasked', fromCache: false, lapsed: false, packs: ['pack_meadow'] })
    expect(listener).toHaveBeenCalledOnce()
    setPassStatus({ state: 'unasked', fromCache: false, lapsed: false, packs: ['pack_meadow', 'pack_moonlit'] })
    expect(listener).toHaveBeenCalledTimes(2)
    setPassStatus({ state: 'unasked', fromCache: false, lapsed: false })
    expect(listener).toHaveBeenCalledTimes(3)
    expect(passStatus().packs).toBeUndefined()
  })

  it("keeps Pass outfits and scenes on screen while Play is slow, and closes them if Play says it ended", async () => {
    vi.stubEnv('VITE_PLATFORM', 'android')
    const { trackPassStatus, gardenPassAccess, canWearItem } = await load()
    const playBilling = await import('./playBilling')
    // The native side answers at once from this device's last confirmation.
    vi.mocked(playBilling.getPassStatus).mockResolvedValueOnce({
      state: 'active',
      fromCache: true,
      lapsed: false,
    })
    let push: ((next: PassStatus) => void) | undefined
    vi.mocked(playBilling.onPassStatusChange).mockImplementationOnce((handler) => {
      push = handler
      return () => undefined
    })
    trackPassStatus()
    await vi.waitFor(() => expect(gardenPassAccess('pass-backdrops').allowed).toBe(true))
    expect(canWearItem([], { id: 'royal-crown', premium: true })).toBe(true)
    // Play, when it answers, has the last word.
    push?.({ state: 'inactive', fromCache: false, lapsed: true })
    expect(gardenPassAccess('pass-backdrops').allowed).toBe(false)
    expect(gardenPassAccess('pass-cosmetics').allowed).toBe(false)
  })

  it('never lets the start-up answer back over one Play has already given', async () => {
    vi.stubEnv('VITE_PLATFORM', 'android')
    const { trackPassStatus, passStatus } = await load()
    const playBilling = await import('./playBilling')
    let answerStartUp: ((value: PassStatus) => void) | undefined
    vi.mocked(playBilling.getPassStatus).mockReturnValueOnce(
      new Promise((resolve) => {
        answerStartUp = resolve
      }),
    )
    let push: ((next: ReturnType<typeof status>) => void) | undefined
    vi.mocked(playBilling.onPassStatusChange).mockImplementationOnce((handler) => {
      push = handler
      return () => undefined
    })
    trackPassStatus()
    push?.(status('inactive'))
    answerStartUp?.({ state: 'active', fromCache: true, lapsed: false })
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(passStatus().state).toBe('inactive')
  })

  it('ignores a stale offer-page refresh after a purchase and a late reply after cleanup', async () => {
    vi.stubEnv('VITE_PLATFORM', 'android')
    const { trackPassStatus, refreshPassStatus, setPassStatus, passStatus } = await load()
    const playBilling = await import('./playBilling')
    const getStatus = vi.mocked(playBilling.getPassStatus)
    getStatus.mockResolvedValueOnce(status('active'))
    const stop = trackPassStatus()
    stop()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(passStatus().state).toBe('checking')
    getStatus.mockResolvedValueOnce(status('inactive'))
    const refresh = refreshPassStatus()
    setPassStatus(status('active'))
    await refresh
    expect(passStatus().state).toBe('active')
  })

  it('grants nothing at start-up to someone Play never confirmed', async () => {
    vi.stubEnv('VITE_PLATFORM', 'android')
    const { trackPassStatus, gardenPassAccess, passStatus } = await load()
    const playBilling = await import('./playBilling')
    // No confirmation on this device, so no provisional answer: the native
    // side waits for Play, and until then the Pass stays closed.
    vi.mocked(playBilling.getPassStatus).mockReturnValueOnce(new Promise(() => undefined))
    trackPassStatus()
    expect(passStatus().state).toBe('checking')
    expect(gardenPassAccess('pass-cosmetics').allowed).toBe(false)
  })
})

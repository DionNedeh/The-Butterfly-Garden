import { afterEach, describe, expect, it, vi } from 'vitest'
import { createEmptyState } from './progression'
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
      ownedItemIds: ['royal-monarch-crown'],
      subscription: { active: true },
      gardenPass: { allowed: true, source: 'verified-provider' },
    } as unknown as AppState
    expect(gardenPassAccess('pass-cosmetics').allowed).toBe(false)
    // Even "owning" a Pass item does not make it wearable without the Pass.
    expect(
      canWearItem(forged.ownedItemIds, { id: 'royal-monarch-crown', premium: true }),
    ).toBe(false)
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
    expect(canWearItem([], { id: 'royal-monarch-crown', premium: true })).toBe(true)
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

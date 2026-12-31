import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getPassOffers,
  managePassSubscription,
  parseOffers,
  subscribeToPass,
} from './passPurchase'

const registerPlugin = vi.hoisted(() => vi.fn())
vi.mock('@capacitor/core', () => ({ registerPlugin }))

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('parseOffers', () => {
  const phase = {
    formattedPrice: '£2.49',
    priceMicros: 2_490_000,
    currency: 'GBP',
    billingPeriod: 'P1M',
    cycles: 0,
    recurrence: 'infinite',
  }

  it('keeps well-formed offers and drops the rest', () => {
    const offers = parseOffers({
      offers: [
        { basePlanId: 'monthly', offerId: null, offerToken: 't1', phases: [phase] },
        { basePlanId: 'yearly', offerToken: 't2', phases: [{ ...phase, priceMicros: '19.99' }] },
        { basePlanId: 'weekly', offerToken: 't3', phases: [] },
        { offerToken: 't4', phases: [phase] },
        'nonsense',
      ],
    })
    expect(offers).toEqual([
      { basePlanId: 'monthly', offerId: null, offerToken: 't1', phases: [phase] },
    ])
  })

  it('treats a missing or malformed list as no offers', () => {
    expect(parseOffers(undefined)).toEqual([])
    expect(parseOffers({ offers: 'none' })).toEqual([])
  })

  it('rejects empty purchase tokens and unusable Play prices', () => {
    const plan = { basePlanId: 'monthly', offerToken: 't1', phases: [phase] }
    expect(parseOffers({
      offers: [
        { ...plan, offerToken: ' ' },
        { ...plan, phases: [{ ...phase, formattedPrice: '' }] },
        { ...plan, phases: [{ ...phase, priceMicros: NaN }] },
        { ...plan, phases: [{ ...phase, currency: '' }] },
      ],
    })).toEqual([])
  })
})

describe('in the PWA', () => {
  it('offers nothing and opens nothing, without touching Capacitor', async () => {
    await expect(getPassOffers()).resolves.toEqual({ offers: [], reachable: false })
    await expect(subscribeToPass('token')).resolves.toEqual({ outcome: 'unavailable' })
    await expect(managePassSubscription()).resolves.toBe(false)
    expect(registerPlugin).not.toHaveBeenCalled()
  })
})

describe('in the Android app', () => {
  it('only confirms a purchase with a fresh, active status', async () => {
    vi.stubEnv('VITE_PLATFORM', 'android')
    vi.resetModules()
    const subscribe = vi.fn()
    registerPlugin.mockReturnValue({ subscribe })
    const billing = await import('./passPurchase')
    for (const status of [
      undefined,
      { state: 'active' },
      { state: 'active', fromCache: true, lapsed: false },
      { state: 'inactive', fromCache: false, lapsed: false },
    ]) {
      subscribe.mockResolvedValueOnce({ outcome: 'purchased', status })
      await expect(billing.subscribeToPass('token')).resolves.toEqual({ outcome: 'unconfirmed' })
    }
  })

  it('reads a failing plugin as a purchase that did not go through', async () => {
    vi.stubEnv('VITE_PLATFORM', 'android')
    vi.resetModules()
    registerPlugin.mockReturnValue({
      subscribe: () => Promise.reject(new Error('not implemented')),
    })
    const billing = await import('./passPurchase')
    await expect(billing.subscribeToPass('token')).resolves.toEqual({ outcome: 'failed' })
  })

  it('passes through a purchase outcome and the status that came with it', async () => {
    vi.stubEnv('VITE_PLATFORM', 'android')
    vi.resetModules()
    registerPlugin.mockReturnValue({
      subscribe: () =>
        Promise.resolve({
          outcome: 'purchased',
          status: { state: 'active', fromCache: false, lapsed: false },
        }),
    })
    const billing = await import('./passPurchase')
    await expect(billing.subscribeToPass('token')).resolves.toEqual({
      outcome: 'purchased',
      status: { state: 'active', fromCache: false, lapsed: false },
    })
  })
})

import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setPassStatus } from '../../lib/passEntitlement'
import * as playBilling from '../../lib/playBilling'
import * as passPurchase from '../../lib/passPurchase'
import type { PassState } from '../../lib/playBilling'
import type { PassOffer } from '../../lib/passPurchase'
import { GardenPassPanel } from './GardenPassPanel'

vi.mock('../../lib/playBilling', () => ({
  // Never answers unless a test says so, so each test sets the state itself.
  getPassStatus: vi.fn(() => new Promise(() => undefined)),
  dismissPassLapseNotice: vi.fn(() => Promise.resolve()),
  onPassStatusChange: vi.fn(() => () => undefined),
}))
vi.mock('../../lib/passPurchase', () => ({
  getPassOffers: vi.fn(),
  subscribeToPass: vi.fn(),
  managePassSubscription: vi.fn(() => Promise.resolve(true)),
}))

const billing = { ...playBilling, ...passPurchase }

const monthlyTrial: PassOffer = {
  basePlanId: 'monthly',
  offerId: 'free-week',
  offerToken: 'monthly-trial-token',
  phases: [
    { formattedPrice: 'Free', priceMicros: 0, currency: 'GBP', billingPeriod: 'P7D', cycles: 1, recurrence: 'finite' },
    { formattedPrice: '£2.49', priceMicros: 2_490_000, currency: 'GBP', billingPeriod: 'P1M', cycles: 0, recurrence: 'infinite' },
  ],
}
const yearly: PassOffer = {
  basePlanId: 'yearly',
  offerId: null,
  offerToken: 'yearly-token',
  phases: [
    { formattedPrice: '£19.99', priceMicros: 19_990_000, currency: 'GBP', billingPeriod: 'P1Y', cycles: 0, recurrence: 'infinite' },
  ],
}

function show(state: PassState, lapsed = false) {
  act(() => setPassStatus({ state, fromCache: false, lapsed }))
}

function renderPanel() {
  const onExploreBackdrops = vi.fn()
  const onOpenCare = vi.fn()
  render(
    <GardenPassPanel
      onExploreBackdrops={onExploreBackdrops}
      onOpenCare={onOpenCare}
    />,
  )
  return { onExploreBackdrops, onOpenCare }
}

describe('GardenPassPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(billing.getPassOffers).mockResolvedValue({
      offers: [yearly, monthlyTrial],
      reachable: true,
    })
    show('checking')
  })

  it('says it is checking before Play has answered', () => {
    renderPanel()
    expect(screen.getByText(/checking your garden pass/i)).toBeInTheDocument()
  })

  it('asks Play when it opens, since opening it is the gardener asking', () => {
    show('unasked')
    renderPanel()
    expect(billing.getPassStatus).toHaveBeenCalledWith({ ask: true })
    expect(screen.getByText(/checking your garden pass/i)).toBeInTheDocument()
  })

  it('states that the rest of the garden needs no subscription', () => {
    renderPanel()
    expect(
      screen.getByText(/everything else in the garden is free and stays free/i),
    ).toBeInTheDocument()
  })

  it('offers each plan at the price Play will charge, with the terms', async () => {
    renderPanel()
    show('inactive')
    expect(
      await screen.findByText('Free for 7 days, then £2.49 a month'),
    ).toBeInTheDocument()
    expect(screen.getByText('£19.99 a year')).toBeInTheDocument()
    expect(screen.getByText(/renew automatically at the price shown/i)).toBeInTheDocument()
    expect(screen.getByText(/you are not charged if you do/i)).toBeInTheDocument()
    expect(screen.getByText(/cancel at any time in google play/i)).toBeInTheDocument()
    // Shortest plan first.
    const buttons = screen.getAllByRole('button', { name: /^subscribe/i })
    expect(buttons[0]).toHaveAccessibleName(/Monthly, Free for 7 days/)
  })

  it('opens the Pass when Play confirms a purchase', async () => {
    const user = userEvent.setup()
    vi.mocked(billing.subscribeToPass).mockResolvedValue({
      outcome: 'purchased',
      status: { state: 'active', fromCache: false, lapsed: false },
    })
    const { onExploreBackdrops } = renderPanel()
    show('inactive')
    await user.click(
      await screen.findByRole('button', { name: /subscribe: yearly/i }),
    )
    expect(billing.subscribeToPass).toHaveBeenCalledWith('yearly-token')
    expect(await screen.findByText(/welcome to the garden pass/i)).toBeInTheDocument()
    expect(screen.getByText(/your garden pass is open/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Explore backdrops' }))
    expect(onExploreBackdrops).toHaveBeenCalled()
  })

  it('says plainly when the gardener backs out', async () => {
    const user = userEvent.setup()
    vi.mocked(billing.subscribeToPass).mockResolvedValue({ outcome: 'cancelled' })
    renderPanel()
    show('inactive')
    await user.click(
      await screen.findByRole('button', { name: /subscribe: monthly/i }),
    )
    expect(await screen.findByText('No purchase was made.')).toBeInTheDocument()
  })

  it('describes a suspended Pass as on hold or paused, with a way to fix either', async () => {
    const user = userEvent.setup()
    renderPanel()
    show('suspended')
    // Play reports account hold and a pause the gardener chose alike, so the
    // words never blame the payment alone.
    expect(screen.getByText(/on hold or paused in google play/i)).toBeInTheDocument()
    expect(screen.getByText(/resume it or update your payment/i)).toBeInTheDocument()
    expect(screen.queryByText(/could not take the last payment/i)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Open Google Play subscriptions' }))
    expect(billing.managePassSubscription).toHaveBeenCalled()
  })

  it('offers the Play subscriptions button only for a suspended Pass', () => {
    renderPanel()
    for (const state of ['active', 'pending', 'inactive', 'unavailable'] as const) {
      show(state)
      expect(
        screen.queryByRole('button', { name: 'Open Google Play subscriptions' }),
      ).toBeNull()
    }
  })

  it('offers to try again when Play cannot be reached', async () => {
    const user = userEvent.setup()
    renderPanel()
    show('unavailable')
    vi.mocked(billing.getPassStatus).mockClear()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(billing.getPassStatus).toHaveBeenCalledWith({ ask: true })
  })

  it('says when a build has no Pass set up, and offers no Play link', () => {
    renderPanel()
    show('unconfigured')
    expect(screen.getByText(/not set up in this version/i)).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /manage or cancel/i }),
    ).toBeNull()
  })

  it('always links to Google Play to manage or cancel', async () => {
    const user = userEvent.setup()
    vi.mocked(billing.managePassSubscription).mockResolvedValueOnce(false)
    renderPanel()
    show('active')
    await user.click(screen.getByRole('button', { name: /manage or cancel in google play/i }))
    expect(billing.managePassSubscription).toHaveBeenCalled()
    expect(await screen.findByText(/could not be opened/i)).toBeInTheDocument()
  })

  it('tells a gardener whose Pass ended, once, that nothing was deleted', async () => {
    const user = userEvent.setup()
    renderPanel()
    show('inactive', true)
    expect(screen.getByText(/resting, not deleted/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(billing.dismissPassLapseNotice).toHaveBeenCalled()
    expect(screen.queryByText(/resting, not deleted/i)).toBeNull()
  })

  it('does not call a Pass on hold ended, or ask the gardener to subscribe again', () => {
    renderPanel()
    show('suspended', true)
    expect(screen.getByText(/come back when the pass resumes/i)).toBeInTheDocument()
    expect(screen.queryByText(/payment goes through/i)).toBeNull()
    expect(screen.queryByText(/has ended/i)).toBeNull()
    expect(screen.queryByText(/subscribe again/i)).toBeNull()
  })

  it('tells a gardener waiting on a payment that it comes back once the payment goes through', () => {
    renderPanel()
    show('pending', true)
    expect(screen.getByText(/come back once the payment goes through/i)).toBeInTheDocument()
  })

  it('says when there is nothing on sale rather than inventing a price', async () => {
    vi.mocked(billing.getPassOffers).mockResolvedValue({ offers: [], reachable: true })
    renderPanel()
    show('inactive')
    expect(await screen.findByText(/no garden pass plans available/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^subscribe/i })).toBeNull()
  })

  it('discards old offers after a status change and retries a failed price lookup', async () => {
    const user = userEvent.setup()
    renderPanel()
    show('inactive')
    expect(await screen.findByRole('button', { name: /subscribe: monthly/i })).toBeEnabled()
    show('suspended')
    vi.mocked(billing.getPassOffers).mockResolvedValueOnce({ offers: [monthlyTrial], reachable: false })
    show('inactive')
    expect(screen.queryByRole('button', { name: /^subscribe/i })).toBeNull()
    await user.click(await screen.findByRole('button', { name: 'Reload prices' }))
    expect(await screen.findByRole('button', { name: /subscribe: yearly/i })).toBeEnabled()
  })
})

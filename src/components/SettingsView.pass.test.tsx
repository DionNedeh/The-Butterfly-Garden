import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createInitialState } from '../lib/progression'
import type { PassState } from '../lib/playBilling'

vi.mock('../lib/native', () => ({ saveTextDocument: vi.fn() }))
vi.mock('../lib/playBilling', () => ({
  getPassStatus: vi.fn(() => new Promise(() => undefined)),
  onPassStatusChange: vi.fn(() => () => undefined),
}))
vi.mock('../lib/passPurchase', () => ({
  managePassSubscription: vi.fn(() => Promise.resolve(true)),
}))

/**
 * Settings' Garden Pass card as the Android app renders it, loaded fresh
 * after the platform is set so the card is in the bundle at all.
 */
async function renderPassCard(state: PassState) {
  vi.stubEnv('VITE_PLATFORM', 'android')
  vi.resetModules()
  const { SettingsView } = await import('./SettingsView')
  const { setPassStatus } = await import('../lib/passEntitlement')
  const billing = await import('../lib/passPurchase')
  const onOpenGardenPass = vi.fn()
  setPassStatus({ state, fromCache: false, lapsed: false })
  render(
    <SettingsView
      state={createInitialState('Tester', 'Test Garden')}
      persistence={{ readOnly: false }}
      onUpdateProfile={vi.fn()}
      onSelectAmbientTrack={vi.fn()}
      onSelectBackdrop={vi.fn()}
      onExportGarden={vi.fn(() => ({ text: '{}' }))}
      onBackupMade={vi.fn()}
      onImportGarden={vi.fn(() => Promise.resolve({ ok: true, message: 'Restored.' }))}
      onDeleteAll={vi.fn(() => Promise.resolve({ ok: true }))}
      onOpenGardenPass={onOpenGardenPass}
    />,
  )
  return {
    manage: vi.mocked(billing.managePassSubscription),
    onOpenGardenPass,
    setPassStatus,
  }
}

describe("Settings' Garden Pass card in the Android app", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it('describes a suspended Pass as on hold or paused, with a way to fix either', async () => {
    const user = userEvent.setup()
    const { manage } = await renderPassCard('suspended')
    expect(
      screen.getByText(
        'Your Garden Pass is on hold or paused in Google Play. Open your Google Play subscriptions to resume it or update your payment.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText(/could not take the last payment/i)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Open Google Play subscriptions' }))
    expect(manage).toHaveBeenCalledTimes(1)
  })

  it('keeps the manage or cancel link, and says when Play cannot be opened', async () => {
    const user = userEvent.setup()
    const { manage } = await renderPassCard('suspended')
    manage.mockResolvedValueOnce(false)
    await user.click(screen.getByRole('button', { name: 'Manage or cancel in Google Play' }))
    expect(
      await screen.findByText('Google Play could not be opened on this device.'),
    ).toBeInTheDocument()
  })

  it('offers the Play subscriptions button only while the Pass is suspended', async () => {
    const { setPassStatus } = await renderPassCard('active')
    expect(screen.getByText('Your Garden Pass is open.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Open Google Play subscriptions' })).toBeNull()
    act(() => setPassStatus({ state: 'pending', fromCache: false, lapsed: false }))
    expect(screen.queryByRole('button', { name: 'Open Google Play subscriptions' })).toBeNull()
  })

  it('opens the Garden Pass from the card', async () => {
    const user = userEvent.setup()
    const { onOpenGardenPass } = await renderPassCard('inactive')
    await user.click(screen.getByRole('button', { name: 'See the Garden Pass' }))
    expect(onOpenGardenPass).toHaveBeenCalled()
  })
})

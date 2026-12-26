import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeBroadcastChannel } from '../../test/fakeBroadcastChannel'
import { LAZY_PAGE_MS } from '../../test/lazyPage'
import { getDraft, loadDrafts, resetDrafts } from '../../lib/drafts'
import {
  chooseAutoLock,
  lockGarden,
  notKeptOnLock,
  turnLockOn,
  unlockGarden,
} from '../../lib/gardenLockActions'
import { createInitialState } from '../../lib/progression'
import { newRecoveryCode } from '../../lib/recoveryCode'
import { gardenRepository } from '../../repository/gardenRepository'
import type { AppState } from '../../types'
import { GoalEditor } from '../GoalEditor'
import { LockGate } from '../LockGate'
import { MonthPlanner } from '../MonthPlanner'
import SightingForm from '../sightings/SightingForm'
import { SettingsView } from '../SettingsView'
import { TodayView } from '../TodayView'
import { LockScreen } from './LockScreen'
import { LockWatch } from './LockWatch'

vi.mock('../../lib/sealing', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/sealing')>()
  return {
    ...actual,
    deriveKey: (secret: string, salt: Uint8Array) => actual.deriveKey(secret, salt, 1_000),
  }
})

const PASSCODE = 'wrens in the hedge'
const TODAY = '2026-09-05'

function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state })
  document.dispatchEvent(new Event('visibilitychange'))
}

const garden = (): AppState => ({
  ...createInitialState('Robin', 'Quiet Corner'),
  goals: [{ id: 'a', title: 'Alpha', schedule: 'daily', weekdays: [], createdDate: '2026-09-01', archived: false }],
})

async function lockedAndOpen() {
  await gardenRepository.save(garden())
  await turnLockOn(PASSCODE, newRecoveryCode())
  expect(gardenRepository.lockState()).toBe('unlocked')
}

function Today() {
  const handlers = Object.fromEntries(
    [
      'onSaveMood', 'onSaveReflection', 'onAddGoal', 'onUpdateGoal', 'onDeleteGoal', 'onCompleteGoal',
      'onSkipGoal', 'onSnoozeGoal', 'onWakeGoal', 'onPlanGoal', 'onSetGoalArchived', 'onUncompleteGoal',
      'onRestoreGoal', 'onAdoptGoal', 'onOpenRecap',
    ].map((name) => [name, () => undefined]),
  ) as unknown as Omit<Parameters<typeof TodayView>[0], 'state' | 'today' | 'moonlightCollected'>
  return <TodayView state={garden()} today={TODAY} moonlightCollected={false} {...handlers} />
}

beforeEach(() => {
  vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel)
})

afterEach(async () => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  setVisibility('visible')
  resetDrafts()
  await gardenRepository.clear().catch(() => undefined)
})

describe('3.2 the auto-lock with a goal being added on Today', { timeout: 30_000 }, () => {
  it('goes ahead in its time, and the goal comes back once the garden is opened', async () => {
    await lockedAndOpen()
    await chooseAutoLock(1)
    render(
      <>
        <Today />
        <LockWatch />
      </>,
    )
    const user = userEvent.setup()
    await user.type(screen.getByRole('combobox', { name: 'Add a goal' }), 'Water the fern')
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    setVisibility('hidden')
    await act(() => vi.advanceTimersByTimeAsync(60_000))
    vi.useRealTimers()
    await waitFor(() => expect(gardenRepository.lockState()).toBe('locked'))
    expect(getDraft('goal-new:title')).toBeUndefined()

    cleanup()
    setVisibility('visible')
    await unlockGarden({ slot: 'passcode', passcode: PASSCODE })
    await loadDrafts()
    render(<Today />)
    expect(screen.getByRole('combobox', { name: 'Add a goal' })).toHaveValue('Water the fern')
  })
})

describe('3.2 what a lock could not keep', { timeout: 30_000 }, () => {
  const lockScreen = () =>
    screen.findByRole('heading', { name: 'Your garden is resting' }, { timeout: LAZY_PAGE_MS })

  it('is said on the lock screen, beside the passcode, and only after the lock that lost it', async () => {
    await lockedAndOpen()
    const page = (open: boolean) => (
      <LockGate>
        <main id="main-content">
          <h1>The garden</h1>
          {open && (
            <>
              <div data-lock-loses="the sighting you were writing" />
              <div data-lock-loses="the garden image you were framing" />
            </>
          )}
        </main>
      </LockGate>
    )
    const { rerender } = render(page(true))
    await act(() => lockGarden(false))
    await lockScreen()
    const said =
      'The sighting you were writing and the garden image you were framing were not saved when the garden locked.'
    expect(screen.getByText(said)).toBeInTheDocument()
    expect(screen.getByLabelText('Passcode', { exact: true })).toHaveAccessibleDescription(said)

    await act(() => unlockGarden({ slot: 'passcode', passcode: PASSCODE }))
    rerender(page(false))
    await screen.findByRole('heading', { name: 'The garden' })
    await act(() => lockGarden(false))
    await lockScreen()
    expect(screen.queryByText(/not saved when the garden locked/)).toBeNull()
  })

  it('names one thing on its own', async () => {
    await lockedAndOpen()
    render(
      <LockGate>
        <main id="main-content">
          <h1>The garden</h1>
          <div data-lock-loses="the change you were making to a sighting" />
        </main>
      </LockGate>,
    )
    await act(() => lockGarden(false))
    await lockScreen()
    expect(
      screen.getByText('The change you were making to a sighting was not saved when the garden locked.'),
    ).toBeInTheDocument()
  })
})

describe('3.2 the auto-lock with a goal being edited on Today', { timeout: 30_000 }, () => {
  it('goes ahead in its time, though Today was left with the editor open, and the editor comes back as it was', async () => {
    await lockedAndOpen()
    await chooseAutoLock(1)
    const page = (today: boolean) => (
      <>
        {today && <Today />}
        <LockWatch />
      </>
    )
    const { rerender } = render(page(true))
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'More for Alpha' }))
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await user.type(screen.getByRole('textbox', { name: /^Edit goal/ }), ' by the window')
    // Today left without Cancel, and drawn again: the editor is put back.
    rerender(page(false))
    rerender(page(true))
    expect(screen.getByRole('textbox', { name: /^Edit goal/ })).toHaveValue('Alpha by the window')
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    setVisibility('hidden')
    await act(() => vi.advanceTimersByTimeAsync(60_000))
    vi.useRealTimers()
    await waitFor(() => expect(gardenRepository.lockState()).toBe('locked'))

    cleanup()
    setVisibility('visible')
    await unlockGarden({ slot: 'passcode', passcode: PASSCODE })
    await loadDrafts()
    render(<Today />)
    expect(screen.getByRole('textbox', { name: /^Edit goal/ })).toHaveValue('Alpha by the window')
  })
})

describe('3.2 what a lock could not keep, from the forms that are no draft', { timeout: 30_000 }, () => {
  const lockScreen = () =>
    screen.findByRole('heading', { name: 'Your garden is resting' }, { timeout: LAZY_PAGE_MS })

  it('is a goal being planned on the month, and nothing once it is planned', async () => {
    await lockedAndOpen()
    const user = userEvent.setup()
    const planned = vi.fn()
    render(
      <LockGate>
        <main id="main-content">
          <h1>Today</h1>
          <MonthPlanner state={garden()} today={TODAY} onPlanGoal={planned} />
        </main>
      </LockGate>,
    )
    const field = screen.getByRole('textbox', { name: 'Plan a goal for this day' })
    await user.type(field, '   ')
    expect(document.querySelector('[data-lock-loses]')).toBeNull()
    await user.type(field, 'Sow the poppies')
    await act(() => lockGarden(false))
    await lockScreen()
    expect(
      screen.getByText('The goal you were planning was not saved when the garden locked.'),
    ).toBeInTheDocument()

    await act(() => unlockGarden({ slot: 'passcode', passcode: PASSCODE }))
    // Opened from the lock screen, focus lands on the page's heading
    // (LockWatch). Type only once it has: a late landing takes the keys.
    await waitFor(() => expect(document.querySelector('#main-content h1')).toHaveFocus(), {
      timeout: LAZY_PAGE_MS,
    })
    await user.type(await screen.findByRole('textbox', { name: 'Plan a goal for this day' }), 'Sow the poppies')
    await user.click(screen.getByRole('button', { name: /^Add to / }))
    expect(planned).toHaveBeenCalledWith('Sow the poppies', TODAY)
    expect(document.querySelector('[data-lock-loses]')).toBeNull()
  })

  it('is a new name being typed in Settings, and nothing once it is saved, or as it was', async () => {
    await lockedAndOpen()
    const user = userEvent.setup()
    const settings = (state: AppState) => (
      <LockGate>
        <main id="main-content">
          <SettingsView
            state={state}
            persistence={{ readOnly: false }}
            onUpdateProfile={() => undefined}
            onSelectAmbientTrack={() => undefined}
            onSelectBackdrop={() => undefined}
            onExportGarden={() => ({ text: '{}' })}
            onImportGarden={() => Promise.resolve({ ok: true, message: '' })}
            onDeleteAll={() => Promise.resolve({ ok: true })}
          />
        </main>
      </LockGate>
    )
    const { rerender } = render(settings(garden()))
    const gardenName = screen.getByRole('textbox', { name: 'Garden name' })
    // Only what Save would change: spaces, or the name it already has, are not.
    await user.type(gardenName, '  ')
    expect(document.querySelector('[data-lock-loses]')).toBeNull()
    await user.clear(gardenName)
    await user.type(gardenName, 'Quiet Corner')
    expect(document.querySelector('[data-lock-loses]')).toBeNull()
    await user.type(gardenName, ' by the Wall')
    await act(() => lockGarden(false))
    await lockScreen()
    expect(
      screen.getByText('The new name you were typing was not saved when the garden locked.'),
    ).toBeInTheDocument()

    await act(() => unlockGarden({ slot: 'passcode', passcode: PASSCODE }))
    // Opened from the lock screen, focus lands on the page's heading
    // (LockWatch). Type only once it has: a late landing takes the keys.
    await waitFor(() => expect(document.querySelector('#main-content h1')).toHaveFocus(), {
      timeout: LAZY_PAGE_MS,
    })
    const yourName = await screen.findByRole('textbox', { name: 'Your name' })
    await user.type(yourName, 'n')
    expect(document.querySelector('[data-lock-loses]')).not.toBeNull()
    // Saved: the garden now holds it.
    const saved = garden()
    rerender(settings({ ...saved, profile: { ...saved.profile!, name: 'Robinn' } }))
    expect(document.querySelector('[data-lock-loses]')).toBeNull()
  })
})

describe('3.2 the time limit on what the auto-lock waits for (D-5)', { timeout: 30_000 }, () => {
  /** A sighting being written, with the watch beside it. */
  async function sightingOpen() {
    render(
      <>
        <SightingForm sightings={[]} today={TODAY} onSave={() => true} onClose={() => undefined} />
        <LockWatch />
      </>,
    )
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('A few words, if you like'), 'On the buddleia')
  }

  /** The lock screen, drawn after the lock, and what it says. */
  async function said(sentence: string) {
    cleanup()
    setVisibility('visible')
    render(<LockScreen />)
    expect(await screen.findByText(sentence)).toBeInTheDocument()
  }

  it('locks with a sighting form open, at twice the time chosen, and says the sighting was not saved', async () => {
    await lockedAndOpen()
    await chooseAutoLock(5)
    await sightingOpen()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    setVisibility('hidden')
    await act(() => vi.advanceTimersByTimeAsync(10 * 60_000 - 1_000))
    expect(gardenRepository.lockState()).toBe('unlocked')
    await act(() => vi.advanceTimersByTimeAsync(1_000))
    vi.useRealTimers()
    await waitFor(() => expect(gardenRepository.lockState()).toBe('locked'))
    await said('The sighting you were writing was not saved when the garden locked.')
  })

  it('counts from when the garden went out of sight, not from each look again', async () => {
    await lockedAndOpen()
    await chooseAutoLock(1)
    render(
      <>
        <form data-auto-lock-waits="" data-lock-loses="the garden image you were framing" />
        <LockWatch />
      </>,
    )
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    setVisibility('hidden')
    await act(() => vi.advanceTimersByTimeAsync(2 * 60_000 - 1))
    expect(gardenRepository.lockState()).toBe('unlocked')
    await act(() => vi.advanceTimersByTimeAsync(1))
    vi.useRealTimers()
    await waitFor(() => expect(gardenRepository.lockState()).toBe('locked'))
    expect(notKeptOnLock()).toEqual(['the garden image you were framing'])
  })

  it('locks the moment it is seen, if the browser held its timer back past the limit', async () => {
    await lockedAndOpen()
    await chooseAutoLock(1)
    await sightingOpen()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    setVisibility('hidden')
    // Time passes, but no timer runs, as in a frozen background tab.
    vi.setSystemTime(Date.now() + 3 * 60_000)
    setVisibility('visible')
    vi.useRealTimers()
    await waitFor(() => expect(gardenRepository.lockState()).toBe('locked'))
    expect(notKeptOnLock()).toEqual(['the sighting you were writing'])
  })

  it('starts again each time the garden goes out of sight', async () => {
    await lockedAndOpen()
    await chooseAutoLock(1)
    await sightingOpen()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    setVisibility('hidden')
    await act(() => vi.advanceTimersByTimeAsync(90_000))
    setVisibility('visible')
    setVisibility('hidden')
    await act(() => vi.advanceTimersByTimeAsync(90_000))
    expect(gardenRepository.lockState()).toBe('unlocked')
    await act(() => vi.advanceTimersByTimeAsync(30_000))
    vi.useRealTimers()
    await waitFor(() => expect(gardenRepository.lockState()).toBe('locked'))
  })

  it('locks with a file being chosen, and names it where no form names itself', async () => {
    await lockedAndOpen()
    await chooseAutoLock(1)
    render(
      <>
        <label>
          Backup file
          <input type="file" />
        </label>
        <LockWatch />
      </>,
    )
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    fireEvent.click(screen.getByLabelText('Backup file'))
    setVisibility('hidden')
    await act(() => vi.advanceTimersByTimeAsync(2 * 60_000))
    vi.useRealTimers()
    await waitFor(() => expect(gardenRepository.lockState()).toBe('locked'))
    await said('The file you were choosing was not saved when the garden locked.')
  })

  it('names only the form, with a photo being chosen for a sighting', async () => {
    await lockedAndOpen()
    await chooseAutoLock(1)
    await sightingOpen()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    fireEvent.click(screen.getByLabelText('Add a photo, if you like'))
    setVisibility('hidden')
    await act(() => vi.advanceTimersByTimeAsync(2 * 60_000))
    vi.useRealTimers()
    await waitFor(() => expect(gardenRepository.lockState()).toBe('locked'))
    expect(notKeptOnLock()).toEqual(['the sighting you were writing'])
  })

  it('takes a time chosen meanwhile, counted from when the garden went out of sight', async () => {
    await lockedAndOpen()
    await chooseAutoLock(15)
    await sightingOpen()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    setVisibility('hidden')
    await act(() => vi.advanceTimersByTimeAsync(3 * 60_000))
    // Storage still answers (fake-indexeddb runs on setImmediate).
    await act(() => chooseAutoLock(5))
    await act(() => vi.advanceTimersByTimeAsync(6 * 60_000))
    expect(gardenRepository.lockState()).toBe('unlocked')
    await act(() => vi.advanceTimersByTimeAsync(60_000))
    await vi.waitFor(() => expect(gardenRepository.lockState()).toBe('locked'))
  })

  it('names a goal being changed in an editor whose words are no draft', async () => {
    await lockedAndOpen()
    await chooseAutoLock(1)
    render(
      <>
        <GoalEditor
          goal={garden().goals[0]}
          today={TODAY}
          completedBefore={false}
          completedToday={false}
          onSave={() => undefined}
          onArchive={() => undefined}
          onDelete={() => undefined}
          onCancel={() => undefined}
        />
        <LockWatch />
      </>,
    )
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    setVisibility('hidden')
    await act(() => vi.advanceTimersByTimeAsync(2 * 60_000))
    vi.useRealTimers()
    await waitFor(() => expect(gardenRepository.lockState()).toBe('locked'))
    await said('The change you were making to a goal was not saved when the garden locked.')
  })

  it('still says something was lost, where what held it names nothing', async () => {
    await lockedAndOpen()
    render(
      <main>
        <div data-auto-lock-waits="" />
        <div data-lock-loses="the sighting you were writing">
          <div data-auto-lock-waits="" />
        </div>
      </main>,
    )
    await act(() => lockGarden(false))
    expect(notKeptOnLock()).toEqual(['the sighting you were writing', 'what you had open'])
  })
})

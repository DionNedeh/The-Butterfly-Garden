import { useEffect } from 'react'
import { SYNC_CHANNEL, type SyncMessage } from '../../hooks/usePersistence'
import {
  autoLockMinutes,
  loadAutoLock,
  cameFromLockScreen,
  lockGarden,
  onAutoLockChange,
  settledFromLockScreen,
} from '../../lib/gardenLockActions'
import { onAppActiveChange } from '../../lib/native'

/**
 * How often a garden out of sight looks again at what it is waiting on (see
 * `waiting` below), in case that has finished while nobody looked.
 */
const WAITING_CHECK_MS = 60_000

/**
 * The auto-lock, while a locked garden is open in this tab: once the garden
 * has been out of sight for the minutes chosen in Settings (never, unless
 * chosen), the key is forgotten and the lock screen comes back. Unsaved
 * words are written first, sealed (lib/gardenLockActions).
 *
 * Out of sight is a hidden tab, or the Android app in the background. A
 * hidden page's timers may be held back by the browser, so the time hidden
 * is also checked the moment the garden is seen again, before anything of
 * it is shown for long.
 *
 * Locking takes the whole app down, so the clock does not start while the
 * gardener is in the middle of something it would throw away: a photo or
 * file being chosen from the garden (whose chooser, or the camera, takes
 * the Android app to the background), or a form whose contents are not kept
 * as a draft -- the sighting form, a garden image being framed -- which
 * marks itself `data-auto-lock-waits`. Settings says so beside the choice.
 * Today's goals, added or edited, are drafts and do not hold the clock; nor
 * do a goal being planned on the month or a new name in Settings, which the
 * lock screen says were not kept (`data-lock-loses`, lib/gardenLockActions).
 * A new time chosen in another tab is taken at once.
 *
 * It never waits for ever: twice the minutes chosen after the garden went out
 * of sight (D-5), it locks whatever it is waiting on, so a sighting form left
 * open still locks. The lock screen then says what it could not keep: each
 * form names itself, and a file being chosen outside one is named here.
 */
export function LockWatch() {
  // Opened from the lock screen, which is gone: focus lands on the page's
  // heading once the app has drawn it (after its splash), never on nothing.
  useEffect(() => {
    if (!cameFromLockScreen()) return
    const until = Date.now() + 10_000
    let frame = 0
    const land = () => {
      const heading = document.querySelector<HTMLElement>('#main-content h1')
      if (heading) {
        if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1
        heading.focus()
        settledFromLockScreen()
      } else if (Date.now() < until) {
        frame = requestAnimationFrame(land)
      } else {
        settledFromLockScreen()
      }
    }
    frame = requestAnimationFrame(land)
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    /** Whether the garden is out of sight now. */
    let out = false
    /** When the garden went out of sight, while it is. */
    let away: number | undefined
    /** When the clock that locks the garden started, while it runs. */
    let since: number | undefined
    let timer: number | undefined
    /** A file field whose chooser (or the camera) is open, not yet put away. */
    let choosing: HTMLInputElement | undefined

    void loadAutoLock().catch(() => undefined)

    /** Whether the gardener is in the middle of something locking would lose. */
    const waiting = () => choosing !== undefined || document.querySelector('[data-auto-lock-waits]') !== null

    /**
     * Lock now. A file being chosen is named for the lock screen, unless it
     * is chosen in a form that names itself (the sighting's photo, say).
     */
    const lock = () => {
      since = undefined
      away = undefined
      const chosen = choosing && !choosing.closest('[data-lock-loses]') ? ['the file you were choosing'] : []
      void lockGarden(false, chosen)
    }

    /**
     * Lock once the minutes chosen have passed since the clock started, or,
     * whatever it waits on, twice the minutes since the garden went out of
     * sight. While it waits, look again now and then.
     */
    const check = () => {
      window.clearTimeout(timer)
      timer = undefined
      const minutes = autoLockMinutes()
      const now = Date.now()
      const limit = minutes === undefined || away === undefined ? undefined : away + 2 * minutes * 60_000
      if (limit !== undefined && now >= limit) {
        lock()
      } else if (since === undefined) {
        if (out) timer = window.setTimeout(hidden, Math.min(WAITING_CHECK_MS, (limit ?? Infinity) - now))
      } else if (minutes !== undefined && limit !== undefined) {
        const left = Math.min(since + minutes * 60_000, limit) - now
        if (left <= 0) lock()
        else if (out) timer = window.setTimeout(check, left)
      }
    }
    const hidden = () => {
      out = true
      away ??= Date.now()
      // Started whatever the minutes, so a time chosen meanwhile counts from
      // when the garden went out of sight, or from when nothing held it.
      if (since === undefined && !waiting()) since = Date.now()
      check()
    }
    const seen = () => {
      out = false
      // Back in the garden, so whatever chooser was open has been put away.
      // Seen in time or not, it is still the time out of sight that counts.
      check()
      choosing = undefined
      since = undefined
      away = undefined
    }
    const follow = () => {
      if (document.visibilityState === 'hidden') hidden()
      else seen()
    }

    // A file input's chooser opens on its click, and is put away with a
    // file (change), without one (cancel), or, where a browser says
    // neither, as focus comes back to the page.
    const putAway = () => {
      if (!choosing) return
      choosing = undefined
      // Still out of sight once it is put away: the clock starts now.
      if (out) hidden()
    }
    const chooser = (event: Event) => {
      const input = event.target
      if (!(input instanceof HTMLInputElement) || input.type !== 'file') return
      if (event.type === 'click') choosing = input
      else putAway()
    }

    // A new time chosen in another tab, taken at once: a garden out of sight
    // for longer than it allows locks now.
    const channel =
      typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(SYNC_CHANNEL)
    if (channel) {
      channel.onmessage = (event: MessageEvent<SyncMessage | undefined>) => {
        if (event.data?.type === 'garden-auto-lock') void loadAutoLock().catch(() => undefined)
      }
    }
    const stopFollowingChoice = onAutoLockChange(() => {
      if (out) hidden()
    })

    document.addEventListener('visibilitychange', follow)
    document.addEventListener('click', chooser, true)
    document.addEventListener('change', chooser, true)
    document.addEventListener('cancel', chooser, true)
    window.addEventListener('focus', putAway)
    const stopFollowingApp = onAppActiveChange((active) => (active ? seen() : hidden()))
    return () => {
      document.removeEventListener('visibilitychange', follow)
      document.removeEventListener('click', chooser, true)
      document.removeEventListener('change', chooser, true)
      document.removeEventListener('cancel', chooser, true)
      window.removeEventListener('focus', putAway)
      stopFollowingApp()
      stopFollowingChoice()
      channel?.close()
      window.clearTimeout(timer)
    }
  }, [])
  return null
}

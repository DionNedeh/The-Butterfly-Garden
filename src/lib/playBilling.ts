/**
 * The Garden Pass's Google Play side, as the web layer sees it.
 *
 * A thin, typed face for GardenBillingPlugin (android/.../billing). Every
 * function checks `import.meta.env.VITE_PLATFORM` inline, like native.ts, so
 * none of this reaches Capacitor in the PWA. Anything the native side sends is
 * checked before it is believed: an unexpected shape reads as "unavailable",
 * never as access.
 *
 * This is the part start-up needs: the Pass's state and its changes. Buying
 * and managing it are in passPurchase.ts, which loads with the pages that do
 * them.
 */
import type { PluginListenerHandle } from '@capacitor/core'
import { attach, inAppPlugin, type Unsubscribe } from './native'

export type PassState =
  /** Not yet asked. */
  | 'checking'
  /**
   * Play was deliberately not asked: nothing on this device has a Garden
   * Pass to follow, and Google's Billing Library is only woken when needed
   * (the Garden Pass page asks when it opens).
   */
  | 'unasked'
  | 'active'
  | 'pending'
  | 'suspended'
  | 'inactive'
  | 'unavailable'
  /** This build has no licence key, so nothing can be verified. */
  | 'unconfigured'

export interface PassStatus {
  state: PassState
  /**
   * Open on the strength of this device's recent confirmation, not Play's
   * answer just now: Play cannot be reached, or, as the app starts, has not
   * answered yet.
   */
  fromCache: boolean
  /** A Pass this device had confirmed has ended, and nobody has been told. */
  lapsed: boolean
  /**
   * The one-time content packs this Google account owns, by Play product
   * id, as the native side last verified them; absent when none. A pack is
   * kept for good, beside the Pass and apart from it. None is sold in 4.0.
   */
  packs?: readonly string[]
}

interface GardenBillingPlugin {
  getStatus(options: { ask: boolean }): Promise<unknown>
  getOffers(): Promise<unknown>
  subscribe(options: { offerToken: string }): Promise<unknown>
  manage(): Promise<void>
  dismissLapseNotice(): Promise<void>
  addListener(
    event: 'statusChanged',
    handler: (status: unknown) => void,
  ): Promise<PluginListenerHandle>
}

const UNAVAILABLE: PassStatus = {
  state: 'unavailable',
  fromCache: false,
  lapsed: false,
}

const STATES: readonly PassState[] = [
  'unasked',
  'active',
  'pending',
  'suspended',
  'inactive',
  'unavailable',
  'unconfigured',
]

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** The native answer, or "unavailable" if it is not one this code knows. */
export function parseStatus(value: unknown): PassStatus {
  if (!isRecord(value)) return UNAVAILABLE
  const state = STATES.find((known) => known === value.state)
  if (!state || typeof value.fromCache !== 'boolean' || typeof value.lapsed !== 'boolean')
    return UNAVAILABLE
  const packs = Array.isArray(value.packs)
    ? (value.packs as unknown[]).filter((id): id is string => typeof id === 'string' && id !== '')
    : []
  return {
    state,
    fromCache: value.fromCache,
    lapsed: value.lapsed,
    ...(packs.length > 0 ? { packs } : {}),
  }
}

/**
 * The plugin, still inside its wrapper object. Never unwrap it into a return
 * value or a resolved promise: the proxy looks like a thenable (see
 * inAppPlugin), so each caller destructures it where it uses it.
 */
export const billing = () => inAppPlugin<GardenBillingPlugin>('GardenBilling')

/**
 * Whether the Pass is open, from Google Play on this device. With
 * `ask: false` Play is only asked if this device has a subscription to
 * follow; otherwise the answer is "unasked".
 */
export async function getPassStatus(
  { ask }: { ask: boolean } = { ask: true },
): Promise<PassStatus> {
  if (import.meta.env.VITE_PLATFORM !== 'android') return UNAVAILABLE
  try {
    const { plugin } = await billing()
    return parseStatus(await plugin.getStatus({ ask }))
  } catch {
    return UNAVAILABLE
  }
}

/** The "your Pass has ended" notice was seen; do not show it again. */
export async function dismissPassLapseNotice(): Promise<void> {
  if (import.meta.env.VITE_PLATFORM !== 'android') return
  try {
    const { plugin } = await billing()
    await plugin.dismissLapseNotice()
  } catch {
    // Shown again next time, which is the safer way round.
  }
}

/** Play's answers as they change: a renewal, a lapse, a payment completing. */
export function onPassStatusChange(
  handler: (status: PassStatus) => void,
): Unsubscribe {
  if (import.meta.env.VITE_PLATFORM !== 'android') return () => undefined
  return attach(
    billing().then(({ plugin }) =>
      plugin.addListener('statusChanged', (status) =>
        handler(parseStatus(status)),
      ),
    ),
  )
}

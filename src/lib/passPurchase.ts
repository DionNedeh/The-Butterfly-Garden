/**
 * Buying and managing the Garden Pass through Google Play: its offers with
 * Play's own prices, Play's purchase sheet, and Play's page for the
 * subscription. Only the Garden Pass panel and Settings use these, so they
 * load with those pages rather than at start-up, which needs only the
 * Pass's state (playBilling.ts).
 */
import { billing, isRecord, parseStatus, type PassStatus } from './playBilling'

export interface PassPricingPhase {
  formattedPrice: string
  priceMicros: number
  currency: string
  /** ISO 8601 duration, e.g. P1M, P1Y, P7D. */
  billingPeriod: string
  cycles: number
  recurrence: 'infinite' | 'finite' | 'once'
}

export interface PassOffer {
  basePlanId: string
  offerId: string | null
  offerToken: string
  phases: PassPricingPhase[]
}

export type PurchaseOutcome =
  | 'purchased'
  | 'pending'
  | 'cancelled'
  | 'unavailable'
  | 'failed'
  /** Play finished, but the Pass could not be confirmed as active. */
  | 'unconfirmed'

function parsePhase(value: unknown): PassPricingPhase | undefined {
  if (!isRecord(value)) return undefined
  const {
    formattedPrice,
    priceMicros,
    currency,
    billingPeriod,
    cycles,
    recurrence,
  } = value
  if (
    typeof formattedPrice !== 'string' ||
    !formattedPrice.trim() ||
    typeof priceMicros !== 'number' ||
    !Number.isSafeInteger(priceMicros) ||
    priceMicros < 0 ||
    typeof currency !== 'string' ||
    !currency.trim() ||
    typeof billingPeriod !== 'string' ||
    typeof cycles !== 'number' ||
    !Number.isSafeInteger(cycles) ||
    cycles < 0 ||
    (recurrence !== 'infinite' &&
      recurrence !== 'finite' &&
      recurrence !== 'once')
  )
    return undefined
  return {
    formattedPrice,
    priceMicros,
    currency,
    billingPeriod,
    cycles,
    recurrence,
  }
}

/** Offers Play sent, dropping any that cannot be shown honestly. */
export function parseOffers(value: unknown): PassOffer[] {
  if (!isRecord(value) || !Array.isArray(value.offers)) return []
  const offers: PassOffer[] = []
  for (const entry of value.offers as unknown[]) {
    if (!isRecord(entry)) continue
    const { basePlanId, offerId, offerToken } = entry
    if (typeof basePlanId !== 'string' || !basePlanId.trim() ||
        typeof offerToken !== 'string' || !offerToken.trim())
      continue
    if (!Array.isArray(entry.phases)) continue
    const phases = (entry.phases as unknown[]).map(parsePhase)
    if (phases.length === 0 || phases.some((phase) => !phase)) continue
    offers.push({
      basePlanId,
      offerId: typeof offerId === 'string' ? offerId : null,
      offerToken,
      phases: phases as PassPricingPhase[],
    })
  }
  return offers
}

const OUTCOMES: readonly PurchaseOutcome[] = [
  'purchased',
  'pending',
  'cancelled',
  'unavailable',
  'failed',
  'unconfirmed',
]

/** The Pass's plans with Play's own local prices; empty if Play cannot say. */
export async function getPassOffers(): Promise<{
  offers: PassOffer[]
  reachable: boolean
}> {
  if (import.meta.env.VITE_PLATFORM !== 'android')
    return { offers: [], reachable: false }
  try {
    const { plugin } = await billing()
    const answer = await plugin.getOffers()
    return {
      offers: parseOffers(answer),
      reachable: isRecord(answer) && answer.reachable === true,
    }
  } catch {
    return { offers: [], reachable: false }
  }
}

/** Open Google Play's purchase sheet for one offer. */
export async function subscribeToPass(offerToken: string): Promise<{
  outcome: PurchaseOutcome
  status?: PassStatus
}> {
  if (import.meta.env.VITE_PLATFORM !== 'android')
    return { outcome: 'unavailable' }
  try {
    const { plugin } = await billing()
    const answer = await plugin.subscribe({ offerToken })
    if (!isRecord(answer)) return { outcome: 'failed' }
    const outcome = OUTCOMES.find((known) => known === answer.outcome)
    if (!outcome) return { outcome: 'failed' }
    const status = answer.status === undefined ? undefined : parseStatus(answer.status)
    if (outcome === 'purchased' && (status?.state !== 'active' || status.fromCache))
      return { outcome: 'unconfirmed' }
    return status ? { outcome, status } : { outcome }
  } catch {
    return { outcome: 'failed' }
  }
}

/** Google Play's own page for this subscription: change, fix payment, cancel. */
export async function managePassSubscription(): Promise<boolean> {
  if (import.meta.env.VITE_PLATFORM !== 'android') return false
  try {
    const { plugin } = await billing()
    await plugin.manage()
    return true
  } catch {
    return false
  }
}

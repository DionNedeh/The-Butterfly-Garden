import { useEffect, useMemo, useRef, useState } from 'react'
import { careActionsForStage } from '../data/careActions'
import { getShopItem, outfitSlots, shopItems } from '../data/shopItems'
import { canWearItem, hasGardenPassFeature } from '../lib/gardenPass'
import { species } from '../data/content'
import { currencyLabel } from '../lib/currency'
import {
  actionDoneToday,
  bondLevel,
  bondProgress,
  BOND_PER_LEVEL,
  careDaysCompleted,
  hasCaredToday,
  nextBondMilestone,
  stageLabels,
  STAGE_CARE_DAYS,
  STAGE_ORDER,
} from '../lib/lifecycle'
import { counted } from '../lib/plural'
import { goalsToGrowAlongside } from '../lib/growAlongside'
import { visibleOutfits, type WearLookResult } from '../lib/wardrobe'
import type { AppState, CreatureStage, FlightPatternId, OutfitPreset, OutfitSlot } from '../types'
import { CreatureSprite } from './sprites/CreatureSprite'
import { OutfitArt } from './sprites/OutfitArt'
import { PettableCreature } from './PettableCreature'
import { Icon } from './Icons'
import { NameArrival } from './NameArrival'
import { CompanionFlight } from './CompanionFlight'
import { CompanionStory } from './care/CompanionStory'
import { GrowAlongside } from './care/GrowAlongside'
import { OutfitLooks } from './care/OutfitLooks'
import { UndoToast, type UndoOffer } from './UndoToast'
import { FieldFacts } from './FieldFacts'
import { GuideLink } from './GuideLink'
// Only Care draws these, so they arrive with it rather than with the
// stylesheet every page waits for.
import './care/care.css'

const stageDescriptions: Record<CreatureStage, string> = {
  egg: 'A tiny egg rests on its host leaf. Keep it warm and watched for three days of care and it will hatch.',
  caterpillar:
    'A very hungry caterpillar! Feed, bathe, and play across three days of care to help it grow toward its chrysalis.',
  chrysalis:
    'Quiet transformation is underway. Three days of gentle mists and encouragement will welcome a butterfly.',
  butterfly:
    'Fully grown and here to stay. Daily care now deepens your bond — and unlocks rewards along the way.',
}

export function CareView({
  state,
  today,
  onCare,
  onEquip,
  onUnequip,
  onSavePreset,
  onWearPreset,
  onRenamePreset,
  onDeletePreset,
  onRestorePreset,
  onRenameCreature,
  onGoToShop,
  openOn,
  onChooseFlight,
  onOpenGuide,
  onAdoptGoal,
}: {
  state: AppState
  /** Current local date, refreshed across midnight by the app shell. */
  today: string
  onCare: (creatureId: string, actionId: string) => void
  onEquip: (creatureId: string, itemId: string) => void
  onUnequip: (creatureId: string, slot: OutfitSlot) => void
  onSavePreset: (creatureId: string, name: string) => void
  onWearPreset: (creatureId: string, presetId: string) => Omit<WearLookResult, 'state'>
  onRenamePreset: (presetId: string, name: string) => void
  onDeletePreset: (presetId: string) => void
  onRestorePreset: (preset: OutfitPreset, index: number) => void
  onRenameCreature: (creatureId: string, name: string) => void
  onGoToShop: () => void
  /** The companion to open on, as "Care for {name}" in the garden asks. */
  openOn?: string
  /** A companion's own flight pattern, or none for the garden's. */
  onChooseFlight?: (creatureId: string, patternId: FlightPatternId | undefined) => void
  /**
   * Open the Guide at a section, from a "What does this do?" link, naming
   * the companion shown, whom the way back returns to.
   */
  onOpenGuide?: (section: string, companionId: string) => void
  /** Grow a companion alongside one of the goals, or none (undefined). */
  onAdoptGoal?: (creatureId: string, goalId: string | undefined) => void
}) {
  const ordered = useMemo(
    () =>
      [...state.creatures].sort(
        (a, b) =>
          STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage) ||
          a.name.localeCompare(b.name),
      ),
    [state.creatures],
  )
  /**
   * One pass over the creatures instead of a scan per chip in the picker,
   * rebuilt when the Pass opens or closes as well.
   */
  const passCosmetics = hasGardenPassFeature('pass-cosmetics')
  const outfitByCreature = useMemo(
    () => visibleOutfits(state.creatures, passCosmetics),
    [state.creatures, passCosmetics],
  )
  // The first egg still waiting for a name, oldest first. Only eggs: one that
  // hatched before the gardener answered keeps its name and is not asked.
  const arrival = state.creatures.find(
    (creature) => creature.stage === 'egg' && creature.awaitingName,
  )
  // The page opens on the companion asked for, or else on the egg being
  // offered a name, so the portrait shows the companion the offer is about.
  const [selectedId, setSelectedId] = useState<string | undefined>(openOn ?? arrival?.id)
  const [nameDraft, setNameDraft] = useState<string>()
  const [undoOffer, setUndoOffer] = useState<UndoOffer>()
  const selected =
    ordered.find((creature) => creature.id === selectedId) ?? ordered[0]

  // Answering the offer removes it. Focus goes to the named companion's chip,
  // which shows the name it now has, rather than falling to the page body.
  // Opened for one companion, focus starts on its chip, where the garden's
  // card handed over.
  const picker = useRef<HTMLDivElement>(null)
  const focusChip = useRef<string | undefined>(openOn)
  useEffect(() => {
    const id = focusChip.current
    if (id === undefined) return
    focusChip.current = undefined
    const chips = picker.current?.querySelectorAll<HTMLElement>('[data-creature-id]') ?? []
    Array.from(chips)
      .find((chip) => chip.dataset.creatureId === id)
      ?.focus()
  })

  if (!selected) {
    return (
      <div className="view care-view">
        <header className="page-header illustrated">
          <div>
            <p className="eyebrow">Companion care</p>
            <h1>The nursery is quiet</h1>
            <p>
              Grow a host plant in your Garden to welcome your first butterfly
              egg, then return here to care for it.
            </p>
          </div>
        </header>
      </div>
    )
  }

  const definition = species.find((item) => item.id === selected.speciesId)
  const actions = careActionsForStage(selected.stage)
  const careDays = careDaysCompleted(selected)
  const caredToday = hasCaredToday(selected, today)
  const outfit = outfitByCreature.get(selected.id)
  const level = bondLevel(selected.bond)
  const progress = bondProgress(selected.bond)
  const milestone = nextBondMilestone(selected.bond)
  const isButterfly = selected.stage === 'butterfly'

  return (
    <div className="view care-view">
      <header className="page-header illustrated">
        <div>
          <p className="eyebrow">Companion care</p>
          <h1>Care &amp; nurture</h1>
          <p>
            Every stage of life needs you: one act of care a day, three days
            per stage, and a bond that lasts forever.
          </p>
        </div>
      </header>

      {arrival && (
        <NameArrival
          key={arrival.id}
          arrival={arrival}
          creatures={state.creatures}
          goals={onAdoptGoal ? goalsToGrowAlongside(state, today) : []}
          onGrowAlongside={(goalId) => onAdoptGoal?.(arrival.id, goalId)}
          onName={(name) => {
            focusChip.current = arrival.id
            setSelectedId(arrival.id)
            setNameDraft(undefined)
            onRenameCreature(arrival.id, name)
          }}
        />
      )}

      <div
        className="creature-picker"
        role="tablist"
        aria-label="Your companions"
        ref={picker}
      >
        {ordered.map((creature) => {
          const isSelected = creature.id === selected.id
          return (
            <button
              key={creature.id}
              role="tab"
              aria-selected={isSelected}
              data-creature-id={creature.id}
              className={`creature-chip ${isSelected ? 'selected' : ''}`}
              onClick={() => {
                setSelectedId(creature.id)
                setNameDraft(undefined)
              }}
            >
              <CreatureSprite
                speciesId={creature.speciesId}
                stage={creature.stage}
                size={44}
                outfit={outfitByCreature.get(creature.id)}
              />
              <span>
                <strong>{creature.name}</strong>
                <small>
                  {stageLabels[creature.stage]}
                  {creature.stage !== 'butterfly' &&
                    ` · ${careDaysCompleted(creature)}/${STAGE_CARE_DAYS}`}
                </small>
              </span>
              {!hasCaredToday(creature, today) && (
                <span className="needs-care-dot" title="Needs care today" />
              )}
            </button>
          )
        })}
      </div>

      <section className="card care-stage-card">
        <div className="care-stage-layout">
          <div className="care-portrait">
            <PettableCreature
              speciesId={selected.speciesId}
              stage={selected.stage}
              size={190}
              outfit={outfit}
              label={`${selected.name} the ${definition?.commonName ?? 'butterfly'}`}
            />
            {caredToday && (
              <span className="cared-today-badge">
                <Icon name="care" size={16} /> Cared for today
              </span>
            )}
          </div>
          <div className="care-summary">
            <div className="care-name-row">
              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  if (nameDraft !== undefined) {
                    onRenameCreature(selected.id, nameDraft)
                    setNameDraft(undefined)
                  }
                }}
              >
                <input
                  className="care-name-input"
                  value={nameDraft ?? selected.name}
                  onChange={(event) => setNameDraft(event.target.value)}
                  maxLength={40}
                  aria-label={`Name for ${selected.name}`}
                />
                {nameDraft !== undefined && nameDraft.trim() !== selected.name && (
                  <button className="secondary-button compact" type="submit">
                    Save
                  </button>
                )}
              </form>
              <p className="care-species">
                {definition?.commonName}
                <em> · {definition?.scientificName}</em>
              </p>
            </div>

            <div className="lifecycle-track" aria-label="Life cycle progress">
              {STAGE_ORDER.map((stage, index) => {
                const currentIndex = STAGE_ORDER.indexOf(selected.stage)
                const status =
                  index < currentIndex
                    ? 'done'
                    : index === currentIndex
                      ? 'current'
                      : 'ahead'
                return (
                  <div key={stage} className={`lifecycle-step ${status}`}>
                    <span className="lifecycle-dot" aria-hidden="true" />
                    <small>{stageLabels[stage]}</small>
                  </div>
                )
              })}
            </div>

            <p className="stage-description">{stageDescriptions[selected.stage]}</p>

            {!isButterfly ? (
              <div className="care-days" aria-label={`${careDays} of ${STAGE_CARE_DAYS} care days complete`}>
                <span>Care days toward {stageLabels[STAGE_ORDER[STAGE_ORDER.indexOf(selected.stage) + 1]]}:</span>
                <span className="care-day-dots" aria-hidden="true">
                  {Array.from({ length: STAGE_CARE_DAYS }, (_, index) => (
                    <span
                      key={index}
                      className={`care-day-dot ${index < careDays ? 'filled' : ''} ${index === careDays && caredToday ? 'today' : ''}`}
                    />
                  ))}
                </span>
                <strong>
                  {careDays} / {STAGE_CARE_DAYS}
                </strong>
              </div>
            ) : (
              <div className="care-days" aria-label="Lifetime care days">
                <span>Days of butterfly care:</span>
                <strong>{careDaysCompleted(selected)}</strong>
              </div>
            )}

            {/* An egg being offered a name is offered its goal there, so
                the page asks once. */}
            {!isButterfly && onAdoptGoal && selected.id !== arrival?.id && (
              <GrowAlongside
                key={selected.id}
                state={state}
                today={today}
                creature={selected}
                onAdopt={onAdoptGoal}
              />
            )}

            <div className="bond-meter" aria-label={`Bond level ${level}`}>
              <div className="bond-heading">
                <span>
                  <Icon name="care" size={16} /> Bond level {level}
                </span>
                <small>
                  {progress} / {BOND_PER_LEVEL} to level {level + 1}
                </small>
              </div>
              <div className="bond-bar">
                <span style={{ width: `${(progress / BOND_PER_LEVEL) * 100}%` }} />
              </div>
              {/* What the next level asks and brings, from the same numbers
                  care pays out by. Not hidden by Settings' "Show day
                  counts", which is about the journal's days: bond is not
                  days, and the meter above already shows it. */}
              <p className="bond-next">
                Next bond level: {counted(milestone.bondToGo, 'more bond point', 'more bond points')}{' '}
                <span aria-hidden="true">→</span>
                <span className="sr-only">for</span>{' '}
                {milestone.stardust} {currencyLabel('stardust')}, {milestone.nectar}{' '}
                {currencyLabel('nectar')}
              </p>
              {onOpenGuide && (
                <GuideLink
                  section="bond"
                  topic="Bond levels"
                  onOpen={(section) => onOpenGuide(section, selected.id)}
                />
              )}
            </div>

            {isButterfly && onChooseFlight && (
              <CompanionFlight state={state} creature={selected} onChoose={onChooseFlight} />
            )}
          </div>
        </div>
      </section>

      <section className="card" aria-labelledby="care-actions-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">{stageLabels[selected.stage]} care</p>
            <h2 id="care-actions-title">Today's care menu</h2>
          </div>
          <span className="count-badge">
            {actions.filter((action) => actionDoneToday(selected, action.id, today)).length}{' '}
            / {actions.length} done
          </span>
        </div>
        <p className="section-explainer">
          Each activity can be done once a day. Activities marked with a supply
          use one from your satchel — stock up in the Shop.
        </p>
        <div className="care-action-grid">
          {actions.map((action) => {
            const done = actionDoneToday(selected, action.id, today)
            const supply = action.requiresItemId
              ? getShopItem(action.requiresItemId)
              : undefined
            const supplyCount = action.requiresItemId
              ? (state.inventory[action.requiresItemId] ?? 0)
              : undefined
            const missingSupply = supply !== undefined && (supplyCount ?? 0) < 1
            return (
              <button
                key={action.id}
                className={`care-action ${done ? 'done' : ''}`}
                disabled={done || missingSupply}
                onClick={() => onCare(selected.id, action.id)}
              >
                <span className="care-action-icon">
                  <Icon name={action.icon} size={26} />
                </span>
                <strong>{action.name}</strong>
                <small>{action.description}</small>
                <span className="care-action-meta">
                  <span className="bond-chip">
                    <Icon name="care" size={14} /> +{action.bond}
                  </span>
                  {supply && (
                    <span className={`supply-chip ${missingSupply ? 'empty' : ''}`}>
                      {supply.name}: {supplyCount}
                    </span>
                  )}
                  {done && <span className="done-chip">Done today</span>}
                </span>
              </button>
            )
          })}
        </div>
        <div className="supply-footer">
          <span>
            Satchel:{' '}
            {Object.entries(state.inventory)
              .filter(([, count]) => count > 0)
              .map(([itemId, count]) => `${getShopItem(itemId)?.name ?? itemId} ×${count}`)
              .join(', ') || 'empty'}
          </span>
          <button className="text-button" onClick={onGoToShop}>
            Restock in the Shop →
          </button>
        </div>
      </section>

      <section className="card" aria-labelledby="wardrobe-title">
        <div className="section-heading wardrobe-heading">
          <div>
            <p className="eyebrow">Wardrobe</p>
            <h2 id="wardrobe-title">Dress {selected.name}</h2>
          </div>
          {(state.ownedItemIds.length > 0 || passCosmetics) && (
            <div className="outfit-stage" aria-hidden="true">
              <CreatureSprite
                speciesId={selected.speciesId}
                stage={selected.stage}
                size={132}
                outfit={outfit}
              />
            </div>
          )}
        </div>
        <p className="section-explainer">
          Cosmetics you own can be equipped on any companion. Items only show
          in stages they fit; nothing is ever lost.
        </p>
        <div className="wardrobe-grid">
          {outfitSlots.map((slot) => {
            const equippedId = selected.outfit[slot.id]
            const options = shopItems.filter(
              (item) =>
                item.kind === 'cosmetic' &&
                item.slot === slot.id &&
                // Ordinary items need ownership; Garden Pass items need
                // access. Filtering on ownership alone made pass cosmetics
                // permanently unreachable, since they are deliberately never
                // written into ownedItemIds.
                canWearItem(state.ownedItemIds, item) &&
                (item.stages ?? []).includes(selected.stage),
            )
            return (
              <div className="wardrobe-slot" key={slot.id}>
                <h3>{slot.label}</h3>
                {options.length === 0 && !equippedId ? (
                  <p className="empty-copy">
                    No {slot.label.toLowerCase()} for this stage yet. Visit the
                    Boutique in the Shop.
                  </p>
                ) : (
                  <div className="wardrobe-options">
                    {options.map((item) => {
                      const isEquipped = equippedId === item.id
                      return (
                        <button
                          key={item.id}
                          className={`wardrobe-item ${isEquipped ? 'equipped' : ''}`}
                          onClick={() =>
                            isEquipped
                              ? onUnequip(selected.id, slot.id)
                              : onEquip(selected.id, item.id)
                          }
                          aria-pressed={isEquipped}
                        >
                          <OutfitArt itemId={item.id} />
                          <span>{item.name}</span>
                          <small>{isEquipped ? 'Wearing — tap to remove' : 'Tap to wear'}</small>
                        </button>
                      )
                    })}
                    {equippedId && !options.some((item) => item.id === equippedId) && (
                      <button
                        className="wardrobe-item equipped"
                        onClick={() => onUnequip(selected.id, slot.id)}
                      >
                        <OutfitArt itemId={equippedId} />
                        <span>{getShopItem(equippedId)?.name ?? 'Item'}</span>
                        <small>Waiting for a fitting stage — tap to unequip</small>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
        <OutfitLooks
          creature={selected}
          presets={state.profile?.outfitPresets ?? []}
          onSave={onSavePreset}
          onWear={onWearPreset}
          onRename={onRenamePreset}
          onDelete={onDeletePreset}
          onRestore={onRestorePreset}
          onOfferUndo={setUndoOffer}
        />
      </section>

      <CompanionStory creature={selected} profile={state.profile} />

      {definition && (
        <section className="card species-fact-card">
          <p className="eyebrow">Field guide</p>
          <h2>{definition.commonName}</h2>
          {/* A deeper bond shares more of what the species is like. */}
          <FieldFacts speciesId={definition.id} level={level} />
        </section>
      )}
      {/* The page's own child, so it is fixed to the screen (see OutfitLooks). */}
      <UndoToast offer={undoOffer} onDone={() => setUndoOffer(undefined)} />
    </div>
  )
}

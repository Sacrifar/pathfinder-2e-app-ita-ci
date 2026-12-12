/**
 * Durata degli effetti accesi dalla libreria («+Bonus → Effetti»): `activeEffects.roundsRemaining`, quando si legge dai dati
 * (`libraryEffectCounter`); cala all'inizio del turno, e a fine turno se `expiry: 'turn-end'` (turnEffects.ts). Solo
 * l'accensione a mano passa di qui: i doni del GM, le offerte accettate e le barre delle posture restano senza contatore.
 * La carta di una composizione offerta agli alleati (`ownCardId`, allyOffers.ts) è un'unica cosa con l'offerta: round e fine insieme.
 * Composizione Persistente (trucchetto di composizione da 1 round: 3 round, 4 con un successo critico): il giocatore alza i round
 * sulla carta dell'effetto; il tiro di Intrattenere non lo fa l'app.
 */
import type { ActiveEffect, Character } from '../types/character';
import { getEffectById, type EffectDef } from '../data/effectLibrary';
import { ALLY_BUFF_CATALOG, getAllyBuffEntry } from '../data/allyBuffCatalog';
import { getSpells } from '../data/pf2e-loader';
import { activateEffect, deactivateEffect, dropOrphanedParts } from './effectActivation';
import { addManualAllyOffer, maxOfferRounds, maxOfferRoundsFor, ownCardEffect, ownCardId, removeManualAllyOffer } from './allyOffers';
import { ownedSpellNames } from './effectSuggestions';
import { mutagenDurationFactor } from './mutagenRules';

/** Round di un effetto di libreria dato da un incantesimo di composizione con durata in round; `undefined` per tutti gli altri */
export function compositionEffectRounds(def: EffectDef): number | undefined {
    const rounds = Number(/^(\d+) rounds?$/.exec(def.duration ?? '')?.[1] ?? 0);
    if (rounds < 1) return undefined;
    const composition = def.sources.some(source => source.kind === 'spell'
        && getSpells().some(spell => spell.name === source.name && spell.traits.includes('composition')));
    return composition ? rounds : undefined;
}

/** Above this a counter in rounds is no use at the table: the card keeps the written duration */
const COUNTED_MINUTES_MAX = 10;
const ROUNDS_PER_MINUTE = 10;

/**
 * Spell effects whose duration a heightened casting makes longer (Angelic Wings 3 rounds, 1 minute at 5th; Fly 5 minutes, 1 hour
 * at 7th…): the data only has the base one and the sheet does not know the rank they were cast at, so no counter ends them early.
 */
export const HEIGHTENED_DURATION_EFFECTS: readonly string[] = ['Angelic Wings', 'Canopy Crawler', 'Dragon Wings', 'Fly', 'Gecko Grip', 'Musical Accompaniment'];

type EffectCounter = { rounds: number; expiry?: 'turn-end' };

/** Sustained, by the effect's own data or by the spell that gives it (not every effect says so) */
const isSustained = (def: EffectDef): boolean => !!def.sustained || def.sources.some(source => source.kind === 'spell'
    && getSpells().some(spell => spell.name === source.name && spell.sustained));

function writtenCounter(def: EffectDef): EffectCounter | undefined {
    // «0 rounds, until the start of your next turn»: one round of the start-of-turn count
    if (def.duration === '0 turn-start') return { rounds: 1 };
    const match = /^(\d+) (round|minute)s?$/.exec(def.duration ?? '');
    if (!match) return undefined;
    const value = Number(match[1]);
    if (match[2] === 'minute') return value >= 1 && value <= COUNTED_MINUTES_MAX ? { rounds: value * ROUNDS_PER_MINUTE } : undefined;
    if (def.endsAtTurnEnd) return { rounds: value, expiry: 'turn-end' };
    return value >= 1 ? { rounds: value } : undefined;
}

/**
 * The counter a library effect starts with, when its duration in the data is rounds or up to 10 minutes. A sustained one ends at
 * the end of your next turn unless you Sustain it, so counting its minute would say too much; the effects that last one round for
 * each Sustain do count that round.
 */
export function libraryEffectCounter(def: EffectDef): EffectCounter | undefined {
    if (HEIGHTENED_DURATION_EFFECTS.includes(def.name)) return undefined;
    const counter = writtenCounter(def);
    return counter && counter.rounds > 1 && isSustained(def) ? undefined : counter;
}

/** The catalog entry of a composition that Lingering Composition prolongs: by the library effect it gives, or by name (hand-written rules) */
function lingeringEntry(effectId: string) {
    const name = getEffectById(effectId)?.name;
    return ALLY_BUFF_CATALOG.find(e => e.lingers && (e.source.type === 'library' ? e.source.effectId === effectId : e.name === name));
}

export const isLingeringCard = (effect: Pick<ActiveEffect, 'effectId'>): boolean => !!lingeringEntry(effect.effectId);

/**
 * A long rest: whatever counts in rounds is long over, the offers to the allies and the effects switched on by hand (the received
 * ones follow the ally's offer). Effects without a counter stay.
 */
export function endTimedEffectsOnRest(character: Character): Character {
    const timed = (character.manualAllyOffers ?? []).filter(o => (o.rounds ?? getAllyBuffEntry(o.key)?.rounds) !== undefined);
    const withdrawn = timed.reduce((current, o) => removeManualAllyOffer(current, o.key), character);
    const effects = withdrawn.activeEffects ?? [];
    const kept = effects.filter(e => e.fromAlly || e.roundsRemaining === undefined);
    return kept.length === effects.length ? withdrawn : { ...withdrawn, activeEffects: dropOrphanedParts(effects, kept) };
}

/** The offer behind the caster's own card of a composition, when there is one */
const offerOfCard = (character: Character, instanceId: string) => character.manualAllyOffers?.find(o => ownCardId(o.key) === instanceId);

/** Switching a card off: the caster's own card of an offered composition withdraws the offer too */
export function removeLibraryEffect(character: Character, instanceId: string): Character {
    const offer = offerOfCard(character, instanceId);
    return offer ? removeManualAllyOffer(character, offer.key) : deactivateEffect(character, instanceId);
}

/**
 * Accensione a mano dalla libreria, col contatore quando la durata si legge dai dati; uno `partOf` prende i round rimasti a quello da
 * cui dipende, se è acceso. Una composizione, un effetto `countdown` e uno `partOf`, riaccesi, rinnovano la carta invece di
 * aggiungerne una (gli altri possono stare accesi due volte: due Resist Energy di tipo diverso).
 */
export function activateLibraryEffect(character: Character, effect: ActiveEffect): Character {
    const def = getEffectById(effect.effectId);
    if (!def) return activateEffect(character, effect);
    const effects = character.activeEffects ?? [];
    const parent = def.partOf ? effects.find(e => !e.fromAlly && getEffectById(e.effectId)?.name === def.partOf) : undefined;
    const counter: EffectCounter | undefined = def.partOf
        ? (parent?.roundsRemaining ? { rounds: parent.roundsRemaining } : undefined)
        : libraryEffectCounter(def);
    const timed: ActiveEffect = counter ? { ...effect, roundsRemaining: counter.rounds, ...(counter.expiry ? { expiry: counter.expiry } : {}) } : effect;
    const composition = compositionEffectRounds(def) !== undefined;
    if (!composition && !def.countdown && !def.partOf) return activateEffect(character, timed);
    // Cast again while it is offered to the allies: the offer starts again too, card included
    const offered = composition ? character.manualAllyOffers?.find(o => {
        const entry = getAllyBuffEntry(o.key);
        return !!entry && ownCardEffect(entry)?.id === effect.effectId;
    }) : undefined;
    if (offered) return addManualAllyOffer(character, { key: offered.key });
    const others = effects.filter(e => e.effectId !== effect.effectId || e.fromAlly);
    // Una trance rinnovata è una trance nuova: quello che durava quanto la vecchia finisce
    return activateEffect({ ...character, activeEffects: dropOrphanedParts(effects, others) }, timed);
}

/**
 * Massimo dei round che si possono scegliere sulla carta; `undefined` = niente contatore da correggere (effetto senza durata, di fine
 * turno o ricevuto, che ha il suo margine). Di norma la durata intera; per le composizioni che Persistente prolunga, chi conosce
 * l'incantesimo ha bisogno del talento e chi non lo conosce lo riceve da un bardo di cui la scheda non sa nulla.
 */
export function maxActiveEffectRounds(character: Character, effect: ActiveEffect): number | undefined {
    if (effect.fromAlly || effect.expiry || effect.roundsRemaining === undefined) return undefined;
    const entry = lingeringEntry(effect.effectId);
    if (!entry) {
        const def = getEffectById(effect.effectId);
        // Estendere Elisir raddoppia il contatore di un mutageno
        return ((def && libraryEffectCounter(def)?.rounds) || 1) * mutagenDurationFactor(character, effect);
    }
    // `ownedSpellNames` da' i nomi in minuscolo
    return (ownedSpellNames(character).has(entry.name.toLowerCase()) ? maxOfferRoundsFor(character, entry) : maxOfferRounds(entry)) ?? 1;
}

/** I round scelti dal giocatore, tra 1 e il massimo. Stesso oggetto se l'effetto non ha un contatore proprio. */
export function setActiveEffectRounds(character: Character, instanceId: string, rounds: number): Character {
    const effect = character.activeEffects?.find(e => e.id === instanceId);
    const max = effect && maxActiveEffectRounds(character, effect);
    if (!effect || max === undefined) return character;
    const next = Math.max(1, Math.min(max, rounds));
    const offered = offerOfCard(character, instanceId);
    return {
        ...character,
        activeEffects: character.activeEffects!.map(e => e.id === instanceId ? { ...e, roundsRemaining: next } : e),
        ...(offered ? { manualAllyOffers: character.manualAllyOffers!.map(o => o === offered ? { ...o, rounds: next } : o) } : {}),
    };
}

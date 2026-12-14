/**
 * Durata degli effetti di libreria: `activeEffects.roundsRemaining`, quando si legge dai dati (`libraryEffectCounter`); cala
 * all'inizio del turno, e a fine turno se `expiry: 'turn-end'` (turnEffects.ts). Lo mettono l'accensione a mano («+Bonus →
 * Effetti»), i doni del GM, l'Ascesa Ciclonica e la Sintonia del terreno (`timedLibraryEffect`); le offerte accettate dagli
 * alleati hanno i round dell'offerta (allyEffects.ts).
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
import { endPreviousCompositionCards, endsPreviousComposition, isOtherComposition } from './compositionLimit';
import { expireTimedTempHp } from './tempHpFromEffect';
import { mapMinionStates } from './minionStates';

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

/**
 * Effects whose duration depends on something no counter reads: Body of Air ends at the end of your next turn unless you Sustain
 * it (up to 5 minutes); Eye of the Arclords stays open 1, 2 or 5 minutes by the rank in Arcana; Wand of Fey Flames lasts as
 * long as Revealing Light on the target, which its saving throw decides.
 */
const VARIABLE_DURATION_EFFECTS: readonly string[] = ['Body of Air', 'Eye of the Arclords', 'Wand of Fey Flames'];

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
    if (HEIGHTENED_DURATION_EFFECTS.includes(def.name) || VARIABLE_DURATION_EFFECTS.includes(def.name)) return undefined;
    const counter = writtenCounter(def);
    return counter && counter.rounds > 1 && isSustained(def) ? undefined : counter;
}

/** The catalog entry of a composition that Lingering Composition prolongs: by the library effect it gives, or by name (hand-written rules) */
function lingeringEntry(effectId: string) {
    const name = getEffectById(effectId)?.name;
    return ALLY_BUFF_CATALOG.find(e => e.lingers && (e.source.type === 'library' ? e.source.effectId === effectId : e.name === name));
}

export const isLingeringCard = (effect: Pick<ActiveEffect, 'effectId'>): boolean => !!lingeringEntry(effect.effectId);

/** The longest written duration in hours a night's rest (8 hours, then the daily preparations) is sure to outlast */
const REST_HOURS = 8;

/** The stances' effects on allies: no duration in their data, but a stance ends with the encounter */
const STANCE_ALLY_EFFECTS: readonly string[] = [
    'Sea Glass Guardians', 'Shattershields', 'Ghosts in the Storm', 'Kindle Inner Flames', 'Orchard\'s Endurance', 'Thermal Nimbus',
    'Devrin\'s Cunning Stance', 'Push Back the Dead!',
];

/**
 * Effects a rest ends although their data has no duration that says so (none, or days that are really «until your next daily
 * preparations»), by the text of what grants them: a triggered reaction or the next check, a shield raised or a grapple, something
 * persistent, a stance, 10 minutes, «until the start of your next turn», «until your next daily preparation».
 * restEndsEffects.test.ts holds the other half: what stays.
 */
export const ENDS_WITH_REST: readonly string[] = [
    // The triggering attack, check or roll, or the next one
    'Guardian\'s Deflection', 'Defense of Liberty', 'Cutting Eye', 'Rapid Retreat', 'Warping Pull', 'Loremaster\'s Etude',
    'Guided by the Stars', 'Roll the Bones of Fate (Good)', 'Tap the Past', 'Helpful Reload', 'Flask of Fellowship', 'Extract Poison',
    'Take its Course (Affliction, Help)', 'Take its Course (Affliction, Hinder)',
    // A raised shield, a grapple, persistent damage
    'Reflexive Shield', 'Forge Warden', 'Catch Pole', 'Static Snare', 'Charged Javelin (Attacker)',
    // Stances, exploration and position
    ...STANCE_ALLY_EFFECTS, 'Cover', 'Scout', 'Follow The Expert',
    // Minutes, or a turn
    'Heroes\' Call', 'Immortal Bastion',
    // Until the next daily preparations
    'Stalwart\'s Ring', 'Anointed Ground', 'Hidden Mind', 'Iron Wine Weakness', 'Rainbow Vinegar Weakness', 'Celestial Armaments',
];

/** True when the effect cannot still be running after a long rest and the daily preparations that follow it */
export function endsWithRest(def: EffectDef): boolean {
    if (def.sustained || ENDS_WITH_REST.includes(def.name)) return true;
    const [, value, unit] = /^(-?\d+) (\S+)$/.exec(def.duration ?? '') ?? [];
    if (unit === 'hours') return Number(value) <= REST_HOURS;
    // «-1 encounter» and «-1 sustained»: the encounter is over, and nobody sustains in their sleep
    return ['round', 'rounds', 'minute', 'minutes', 'turn-start', 'encounter', 'sustained'].includes(unit);
}

/** A written duration of 1 minute at most: up to 10 rounds, or «1 minutes» (Foundry's form) */
const UP_TO_A_MINUTE = /^(([1-9]|10) rounds?|1 minutes?)$/;

/**
 * Written as 1 minute, yet the card can stand for longer: a higher rank (Dragon Wings at 8th and Musical Accompaniment at 2nd last
 * 10 minutes), Arcana (Eye of the Arclords, 2 or 5 minutes), a critical failure (Albatross Curse, 1 hour).
 */
const MAY_OUTLAST_A_MINUTE: readonly string[] = ['Albatross Curse (Failure)', 'Dragon Wings', 'Eye of the Arclords', 'Musical Accompaniment'];

/**
 * Over with the encounter: its duration says so, or it is a stance's effect on allies, or it is 1 minute at most and has been on
 * during a turn of yours (`seenTurn`): the fight is then taken to have used it up, rounds left or not. One that no turn has seen was
 * lit to prepare the next fight and stays.
 */
function endsWithEncounter(effectId: string, seenTurn: boolean | undefined): boolean {
    const def = getEffectById(effectId);
    if (!def || MAY_OUTLAST_A_MINUTE.includes(def.name)) return false;
    const duration = def.duration ?? '';
    return / encounter$/.test(duration) || STANCE_ALLY_EFFECTS.includes(def.name) || (!!seenTurn && UP_TO_A_MINUTE.test(duration));
}

/**
 * The encounter is over: the offers to the allies and the effects switched on by hand that end with it go (the received ones follow
 * the ally's offer). Same object when there is none.
 */
export function endEncounterEffects(character: Character): Character {
    const offered = (character.manualAllyOffers ?? []).filter(o => {
        const entry = getAllyBuffEntry(o.key);
        if (!entry) return false;
        // The rounds of the catalog are the written duration, the only one an offer with rules written by hand has (Benediction)
        if (o.seenTurn && entry.rounds !== undefined && entry.rounds <= ROUNDS_PER_MINUTE) return true;
        return entry.source.type === 'library' && endsWithEncounter(entry.source.effectId, o.seenTurn);
    });
    const withdrawn = offered.reduce((current, o) => removeManualAllyOffer(current, o.key), character);
    const effects = withdrawn.activeEffects ?? [];
    const kept = effects.filter(e => e.fromAlly || !endsWithEncounter(e.effectId, e.seenTurn));
    return kept.length === effects.length ? withdrawn : { ...withdrawn, activeEffects: dropOrphanedParts(effects, kept) };
}

/**
 * A long rest: whatever counts in rounds is long over, the offers to the allies and the effects switched on by hand (the received
 * ones follow the ally's offer), and whatever else cannot outlast the night (`endsWithRest`). The others stay.
 */
export function endTimedEffectsOnRest(character: Character): Character {
    const endsByName = (effectId: string | undefined) => { const def = effectId ? getEffectById(effectId) : undefined; return !!def && endsWithRest(def); };
    const timed = (character.manualAllyOffers ?? []).filter(o => {
        const entry = getAllyBuffEntry(o.key);
        return (o.rounds ?? entry?.rounds) !== undefined || (entry?.source.type === 'library' && endsByName(entry.source.effectId));
    });
    // Temporary HP that last until the start of your next turn are long gone, even if their aura is still on
    const rested = expireTimedTempHp(character, 'rest');
    const withdrawn = timed.reduce((current, o) => removeManualAllyOffer(current, o.key), rested);
    const effects = withdrawn.activeEffects ?? [];
    // An elixir made indefinite (Eternal Elixir) stays, whatever its written duration says
    const kept = effects.filter(e => e.fromAlly || e.eternal || (e.roundsRemaining === undefined && !endsByName(e.effectId)));
    const rest = kept.length === effects.length ? withdrawn : { ...withdrawn, activeEffects: dropOrphanedParts(effects, kept) };
    // The minions' cards follow the same rule (their view has no minionStates: no second level)
    return mapMinionStates(rest, endTimedEffectsOnRest);
}

/** The offer behind the caster's own card of a composition, when there is one */
const offerOfCard = (character: Character, instanceId: string) => character.manualAllyOffers?.find(o => ownCardId(o.key) === instanceId);

/** Switching a card off: the caster's own card of an offered composition withdraws the offer too */
export function removeLibraryEffect(character: Character, instanceId: string): Character {
    const offer = offerOfCard(character, instanceId);
    return offer ? removeManualAllyOffer(character, offer.key) : deactivateEffect(character, instanceId);
}

/** A new composition of the character's own ends the one before: its offer to the allies and its card (compositionLimit.ts) */
function endForNewComposition(character: Character, next: EffectDef): Character {
    if (!endsPreviousComposition(character, next)) return character;
    const ended = (character.manualAllyOffers ?? []).filter(o => {
        const entry = getAllyBuffEntry(o.key);
        const card = entry && ownCardEffect(entry);
        return !!card && isOtherComposition(card, next);
    });
    return endPreviousCompositionCards(ended.reduce((current, o) => removeManualAllyOffer(current, o.key), character), next);
}

/** The card with the counter its duration gives (`libraryEffectCounter`); a `partOf` one takes what is left of the one it depends on */
export function timedLibraryEffect(character: Character, effect: ActiveEffect): ActiveEffect {
    const def = getEffectById(effect.effectId);
    if (!def) return effect;
    const parent = def.partOf ? character.activeEffects?.find(e => !e.fromAlly && getEffectById(e.effectId)?.name === def.partOf) : undefined;
    const counter: EffectCounter | undefined = def.partOf
        ? (parent?.roundsRemaining ? { rounds: parent.roundsRemaining } : undefined)
        : libraryEffectCounter(def);
    return counter ? { ...effect, roundsRemaining: counter.rounds, ...(counter.expiry ? { expiry: counter.expiry } : {}) } : effect;
}

/**
 * Accensione a mano dalla libreria, col contatore quando la durata si legge dai dati; uno `partOf` prende i round rimasti a quello da
 * cui dipende, se è acceso. Una composizione, un effetto `countdown` e uno `partOf`, riaccesi, rinnovano la carta invece di
 * aggiungerne una (gli altri possono stare accesi due volte: due Resist Energy di tipo diverso).
 */
export function activateLibraryEffect(current: Character, effect: ActiveEffect): Character {
    const def = getEffectById(effect.effectId);
    if (!def) return activateEffect(current, effect);
    const character = endForNewComposition(current, def);
    const effects = character.activeEffects ?? [];
    const timed = timedLibraryEffect(character, effect);
    const composition = compositionEffectRounds(def) !== undefined;
    // Cast again while it is offered to the allies: the offer starts again too, card included. A casting that differs from what
    // the offer fixes (Blessing of Defiance with 2 actions, offered with 3) is not that offer
    const offered = character.manualAllyOffers?.find(o => {
        const entry = getAllyBuffEntry(o.key);
        return !!entry && ownCardEffect(entry)?.id === effect.effectId
            && Object.entries(entry.fixedChoices ?? {}).every(([flag, value]) => effect.choices?.[flag] === value);
    });
    if (offered) return addManualAllyOffer(character, { key: offered.key, ...(effect.choices ? { choices: effect.choices } : {}) });
    if (!composition && !def.countdown && !def.partOf) return activateEffect(character, timed);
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
        // The own card of an offer goes up to what the offer can last (a hand-written entry has no duration of its own to read)
        const offer = offerOfCard(character, effect.id);
        const offeredEntry = offer && getAllyBuffEntry(offer.key);
        if (offeredEntry) return maxOfferRoundsFor(character, offeredEntry) ?? 1;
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

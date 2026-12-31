/**
 * Condizioni e buff sui tiri degli incantesimi (attacco, CD, danni), secondo le regole di cumulo del PF2e.
 *
 * - Attacco con incantesimo: è un tiro per colpire, quindi riceve i buff `attack` e `spell-attack` (stesso pool per
 *   tipo: Eroismo + Benedizione = +1, non +2) e le penalità delle condizioni (Spaventato/Infermo a tutto, Instupidito
 *   su Int/Sag/Car, Maldestro solo se la caratteristica chiave è la Des, penalità non di stato come Prono).
 * - CD dell'incantesimo: buff `spell-dc` e penalità di stato delle condizioni (stesse regole, senza i modificatori
 *   propri dei tiri per colpire).
 * - Danni: i buff `damage` valgono su ogni tiro per i danni, quindi anche sul danno iniziale di un incantesimo
 *   (non su persistente, schizzo, né sulla guarigione).
 * Le penalità di stato (Spaventato + Instupidito) non si sommano: vale la peggiore (`getAbilityStatusPenalty`).
 */

import type { AbilityName, Buff } from '../types/character';
import type { Character } from '../types/character';
import {
    calculateConditionPenalties,
    combineItemBonus,
    getAttackPenaltyParts,
    getBuffBonus,
    getDCPenaltyParts,
    getEffectiveConditions,
} from './conditionModifiers';
import type { ConditionPenaltyParts } from './conditionModifiers';
import type { ExistingBonuses } from './optionalRollStore';
import { getUnleashPsycheSpellDamageBonus } from './psychicAmps';
import type { SpellshapeOrigin } from './spellshapeBar';
import { getAutoHeightenRank } from './spellHeightening';
import { getSorcerousPotencyModifier } from './sorcererPotency';
import { suppressesFire } from './rangeToggles';
import { sereneSpellPenalty } from './mutagenRules';
import { applyFontHandsDice } from './clericDivineFont';
import { applyActiveSpellModificationToDamage, applySpellModificationDamageType } from './spellModifications';
import type { OptionalRollModifier } from './situationalEffects';

type BuffList = Pick<Buff, 'type' | 'selector' | 'bonus' | 'condition' | 'weaponTraits'>[] | undefined;

/**
 * Bonus ai tiri per colpire degli incantesimi dai buff: `attack` e `spell-attack` condividono i tipi (vale il più alto
 * per tipo). Con `condition` (penalità delle condizioni, vedi `getSpellAttackConditionParts`) entra nello stesso cumulo:
 * la penalità di stato di una condizione e quella di un buff non si sommano (vale la peggiore).
 */
export function getSpellAttackBuffBonus(buffs: BuffList, condition?: ConditionPenaltyParts): number {
    return combineItemBonus(0, buffs, ['attack', 'spell-attack'], undefined, condition);
}

/** Bonus alla CD degli incantesimi dai buff (`spell-dc`); con `condition`, stesso cumulo per tipo delle condizioni. */
export function getSpellDCBuffBonus(buffs: BuffList, condition?: ConditionPenaltyParts): number {
    return getBuffBonus(buffs, 'spell-dc', undefined, condition);
}

const isPositiveStatus = (b: { type: string; bonus: number }): boolean => b.type === 'status' && b.bonus > 0;

/**
 * Parte di STATO dei bonus ai danni sempre attivi: il più alto fra i buff `damage` di stato e `extraStatus`
 * (altri bonus di stato ai danni dell'incantesimo, es. la Psiche scatenata del Psichico). Bonus di stato di fonti
 * diverse non si sommano.
 */
export function getSpellStatusDamageBonus(buffs: BuffList, extraStatus = 0): number {
    return Math.max(Math.max(0, extraStatus), getBuffBonus((buffs ?? []).filter(isPositiveStatus), 'damage'));
}

/**
 * Bonus ai danni dei tiri per i danni dai buff (`damage`), con il normale cumulo per tipo; `extraStatus` entra
 * nello stesso pool di stato dei buff (vale il più alto, non la somma).
 */
export function getSpellDamageBuffBonus(buffs: BuffList, extraStatus = 0): number {
    const rest = getBuffBonus((buffs ?? []).filter(b => !isPositiveStatus(b)), 'damage');
    return rest + getSpellStatusDamageBonus(buffs, extraStatus);
}

/**
 * Modificatore opzionale di STATO ai danni (Potenza stregonesca) quando c'è già un bonus di stato sempre attivo:
 * si somma solo la parte in più (stato 3 con stato +1 già nel tiro → +2, totale 3). Se non aggiunge nulla: null.
 */
export function reduceStatusOptionalDamage<T extends { bonus: number; bonusType: string }>(mod: T, alwaysOnStatus: number): T | null {
    if (mod.bonusType !== 'status') return mod;
    const extra = mod.bonus - Math.max(0, alwaysOnStatus);
    return extra > 0 ? { ...mod, bonus: extra } : null;
}

/**
 * Bonus e penalità tipizzati già dentro il modificatore di attacco con incantesimo (buff `attack`/`spell-attack` e penalità delle
 * condizioni, gli stessi di `calculateSpellAttackModifier`), per il tiro: una spunta opzionale dello stesso tipo (Vindication, ...)
 * non si somma, vale il più alto (la penalità peggiore). Tutti col selettore `spell-attack` del tiro.
 * Solo l'attacco: sui danni la riduzione sta già nelle spunte (`alwaysOnStatus`), il tiro non ne fa una seconda.
 */
export function getSpellAttackExistingBonuses(character: Character, keyAbility: AbilityName): ExistingBonuses {
    const existing: ExistingBonuses = (character.buffs ?? [])
        .filter(b => !b.condition && !b.weaponTraits?.length && (b.selector === 'attack' || b.selector === 'spell-attack'))
        .map(b => ({ type: b.type, bonus: b.bonus, selector: 'spell-attack' as const }));
    const parts = getSpellAttackConditionParts(character, keyAbility);
    if (parts.status < 0) existing.push({ type: 'status', bonus: parts.status, selector: 'spell-attack' });
    if (parts.other < 0) existing.push({ type: 'circumstance', bonus: parts.other, selector: 'spell-attack' });
    return existing;
}

/** Penalità delle condizioni all'attacco con incantesimo, divisa per tipo (stato / altro). */
export function getSpellAttackConditionParts(character: Character, keyAbility: AbilityName): ConditionPenaltyParts {
    return getAttackPenaltyParts(calculateConditionPenalties(getEffectiveConditions(character)), keyAbility);
}

/** Penalità delle condizioni alla CD dell'incantesimo, divisa per tipo (stato / altro). */
export function getSpellDCConditionParts(character: Character, keyAbility: AbilityName): ConditionPenaltyParts {
    return getDCPenaltyParts(keyAbility, calculateConditionPenalties(getEffectiveConditions(character)));
}

/** Penalità delle condizioni all'attacco con incantesimo (≤ 0). */
export function getSpellAttackConditionPenalty(character: Character, keyAbility: AbilityName): number {
    const p = getSpellAttackConditionParts(character, keyAbility);
    return p.status + p.other + (p.untyped ?? 0);
}

/** Penalità delle condizioni alla CD dell'incantesimo (≤ 0). */
export function getSpellDCConditionPenalty(character: Character, keyAbility: AbilityName): number {
    const p = getSpellDCConditionParts(character, keyAbility);
    return p.status + p.other + (p.untyped ?? 0);
}

/**
 * Modificatore di attacco con incantesimo: base (caratteristica + competenza) + buff + condizioni. La penalità di stato
 * delle condizioni e quella dei buff non si sommano: vale la peggiore (come per bonus dello stesso tipo).
 */
export function calculateSpellAttackModifier(character: Character, keyAbility: AbilityName, base: number): number {
    return base + getSpellAttackBuffBonus(character.buffs, getSpellAttackConditionParts(character, keyAbility));
}

/** CD dell'incantesimo: base (10 + caratteristica + competenza) + buff `spell-dc` + condizioni (stesso cumulo per tipo). */
export function calculateSpellDCValue(character: Character, keyAbility: AbilityName, base: number): number {
    return base + getSpellDCBuffBonus(character.buffs, getSpellDCConditionParts(character, keyAbility));
}

/**
 * Formula dei danni di `spell` con i buff `damage` del personaggio e `extraStatus` (stesso pool di stato).
 * Una cura pura (`healingOnly`, kinds Foundry solo "healing") non riceve il bonus; Guarire / Infliggere ferite
 * hanno anche il kind "damage": la parte di danno lo riceve.
 */
export function applyCharacterSpellDamageBonus<T extends string | null | undefined>(character: Pick<Character, 'buffs'>, spell: { healingOnly?: boolean }, damage: T, extraStatus = 0): T {
    return applySpellDamageBonus(damage, getSpellDamageBuffBonus(character.buffs, extraStatus), { healing: !!spell.healingOnly });
}

/** Indice del primo danno diretto (né persistente, né da schizzo, né cura) fra le parti di una formula, o -1. */
function findDirectDamagePart(parts: string[]): number {
    return parts.findIndex(p => /^(?:\d+d\d+(?:\s*[+-]\s*\d+)?|\d+)(?=\s|$)/.test(p.trim()) && !/\b(?:persistent|splash|healing)\b/i.test(p));
}

/** La formula ha un danno diretto a cui un bonus ai danni può essere applicato. */
export function hasDirectSpellDamage(damage: string | null | undefined): boolean {
    return !!damage && findDirectDamagePart(damage.split(/\s+\+\s+/)) !== -1;
}

/**
 * Incantesimi con kinds Foundry "danno + cura" (stessa formula): curano uno dei bersagli e feriscono l'altro
 * (Guarire: cura i vivi, ferisce i non morti; Infliggere ferite: il contrario). I bonus ai danni valgono solo per il
 * ramo danno. Il flag non sta su `LoadedSpell`: l'elenco è verificato contro i JSON in spellRollModifiers.test.ts.
 */
export const HEAL_OR_DAMAGE_SPELL_NAMES: ReadonlySet<string> = new Set([
    'Heal', 'Harm', 'Soothing Mist', 'Cloak of Light', 'Summon Healing Servitor', 'Field of Life', 'Heartbolt',
]);

/** Per nome inglese (`LoadedSpell.id` è l'`_id` di Foundry, non uno slug). */
export function isHealOrDamageSpell(spell: { name?: string; healingOnly?: boolean }): boolean {
    return !spell.healingOnly && !!spell.name && HEAL_OR_DAMAGE_SPELL_NAMES.has(spell.name);
}

/** Rango a cui si lancia l'incantesimo ai fini dei bonus ai danni: trucchetti e focus crescono col livello. */
export function getSpellDamageRank(
    character: Pick<Character, 'level'>,
    spell: { rank: number; baseRank?: number; heightenedLevel?: number; fixedRank?: number; traits?: string[] },
    heightenedLevel?: number,
): number {
    // An item casting a cantrip or focus spell at a rank of its own (getFixedRankSpell): it does not follow the level
    if (spell.fixedRank) return spell.fixedRank;
    const traits = spell.traits ?? [];
    if (spell.rank === 0 || traits.includes('cantrip') || traits.includes('focus')) return getAutoHeightenRank(character.level || 1);
    return heightenedLevel || spell.heightenedLevel || spell.baseRank || spell.rank;
}

export interface ResolvedSpellDamage<T extends string | null | undefined = string | null | undefined> {
    /** Formula del ramo danno con i bonus ai danni (buff e Psiche scatenata nello stesso pool di stato). */
    damage: T;
    /** Solo per gli incantesimi "danno + cura": la formula della cura, SENZA bonus ai danni. */
    healing?: string;
    /** La cura ha numeri suoi, diversi dal danno (Imposizione delle Mani): il testo la nomina sempre, o i due numeri non si distinguono. */
    healingIsOwnFormula?: boolean;
    /** Bonus di stato della Psiche scatenata entrato nella formula (0 se non è entrato). */
    unleash: number;
    /** Bonus di stato ai danni davvero presente nel tiro: serve a ridurre le spunte di stato (Potenza stregonesca). */
    alwaysOnStatus: number;
}

/** Drawbacks also apply to separate spell rolls (including persistent damage
 * and imbued Strikes), even when those rolls don't receive damage bonuses. */
export function applySpellDamageRestrictions<T extends string | null | undefined>(character: Character, damage: T): T {
    if (!damage) return damage;
    const noFire = suppressesFire(character);
    const serene = sereneSpellPenalty(character);
    if (!noFire && !serene) return damage;
    return damage.split(/\s+\+\s+/).filter(p => !noFire || !/\bfire\b/i.test(p)).map(part => {
        const dice = /^(\d+)d\d+/.exec(part.trim());
        return serene && dice && !/\bhealing\b/i.test(part) ? adjustSpellPart(part, -Number(dice[1])) : part;
    }).join(' + ') as T;
}

/**
 * Unico punto che calcola i danni di un incantesimo per riga, dettaglio e tiro: buff ai danni + Psiche scatenata
 * (stesso pool di stato, vale il più alto). I bonus "sempre attivi" contano solo se sono davvero entrati nella
 * formula (c'è un danno diretto e l'incantesimo non è una cura pura): altrimenti non riducono le spunte di stato.
 */
export function resolveSpellDamage<T extends string | null | undefined>(
    character: Character,
    spell: { name?: string; healingOnly?: boolean; healingPerRank?: { amount: number; type: string } },
    damage: T,
    castRank: number,
    /** Punti ferita in più della sola cura (Guarire a 2 azioni: +8 per rango): vanno al ramo cura, mai al danno. */
    extraHealing = 0,
    origin?: SpellshapeOrigin | 'any',
    /** Un Colpo successivo al lancio mantiene i buff ai danni, ma non Psiche Scatenata. */
    initialDamage = true,
    // Apply the spellshape to damage only. Heal/Harm retain the original healing type.
    convertDamage?: (formula: T) => T,
): ResolvedSpellDamage<T> {
    // Spell Trickster (lotto 3a): the modification the character casts this spell with changes the dice (Choking Smoke, Lingering Flames) before any bonus is added;
    // «Normal» (or under the minimum rank of the modification) leaves the damage as it is. The same function for the row, the dice window and the detail
    // Healing Hands / Harming Hands: the d8s of Heal / Harm are d10s whatever the source of the spell (font, repertoire, innate, item): the description does not limit it
    const withHands = applyFontHandsDice(character, (spell as { id?: string }).id ?? spell.name?.toLowerCase(), (damage ?? null) as string | null) as T;
    damage = (damage ? withHands : damage) as T;
    const adjusted = applyActiveSpellModificationToDamage(character, spell, damage, castRank);
    const modified = applySpellModificationDamageType(character, spell, adjusted, castRank);
    const typed = convertDamage && !spell.healingOnly ? convertDamage(modified) : modified;
    const penalized = spell.healingOnly ? typed : applySpellDamageRestrictions(character, typed);
    const entered = !spell.healingOnly && hasDirectSpellDamage(penalized);
    const unleash = entered && initialDamage && origin !== 'archetype' ? getUnleashPsycheSpellDamageBonus(character, castRank) : 0;
    return {
        // Divine Castigation (e le altre modifiche con un tipo di danno): il tipo cambia solo al ramo DANNO, la cura sotto parte dalla formula originale
        // (the +1 of Burn It! to the persistent fire written in the formula itself is added by `withPersistentBonuses` where the row and the roll are built: it reads the
        // active rules, and this module is part of an import cycle with them)
        damage: applyCharacterSpellDamageBonus(character, spell, penalized, unleash),
        ...(damage && isHealOrDamageSpell(spell) ? { healing: applySpellDamageBonus(damage as string, extraHealing) } : {}),
        // Lay on Hands / Touch of the Void: a flat heal per rank, its own numbers next to the damage dice
        ...(spell.healingPerRank ? { healing: `${spell.healingPerRank.amount * Math.max(1, castRank)} ${spell.healingPerRank.type}`, healingIsOwnFormula: true } : {}),
        unleash,
        alwaysOnStatus: entered ? getSpellStatusDamageBonus(character.buffs, unleash) : 0,
    };
}

export const SORCEROUS_POTENCY_HEALING_ID = 'class:sorcerous-potency-healing';

/**
 * Spunta di Potenza stregonesca per il tiro di un incantesimo lanciato da uno slot (la regola vale anche per i danni
 * e la guarigione iniziali). Si riduce solo del bonus di stato ai danni che è DAVVERO nella formula (`resolved`):
 * - danno: stato 3 con un +1 di stato già nel tiro → +2 (totale 3); se il bonus non è nel tiro, Potenza resta intera;
 * - incantesimo "danno + cura": la cura non ha bonus ai danni sempre attivi, quindi Potenza vi vale intera. Se il danno
 *   ne ha uno, le spunte sono due (danno ridotta, cura intera: selettore `spell-healing`).
 */
export function getSpellPotencyModifiers(character: Character, castRank: number, resolved: ResolvedSpellDamage): OptionalRollModifier[] {
    const base = getSorcerousPotencyModifier(character, castRank);
    if (!base) return [];
    const damageMod = reduceStatusOptionalDamage(base, resolved.alwaysOnStatus);
    if (resolved.healing === undefined) return damageMod ? [damageMod] : [];
    // Una sola spunta per i due tiri dello stesso lancio (cura e danno ai non morti): si consuma dopo il lancio, non dopo il primo tiro
    if (resolved.alwaysOnStatus <= 0) return [{ ...base, selectors: [...base.selectors, 'spell-healing'], sharedAcross: ['spell-damage', 'spell-healing'] }];
    return [
        ...(damageMod ? [damageMod] : []),
        { ...base, id: SORCEROUS_POTENCY_HEALING_ID, name: 'Sorcerous Potency', source: 'Sorcerous Potency (healing)', sourceIt: 'Potenza Stregonesca (cura)', selectors: ['spell-healing'] },
    ];
}

/**
 * Testo della colonna danni: per gli incantesimi "danno + cura" con un bonus, la cura (senza bonus) e il danno
 * (con bonus) sono mostrati entrambi; altrimenti la sola formula.
 */
export function formatResolvedSpellDamage(
    r: ResolvedSpellDamage,
    localize: (formula: string) => string,
    damageLabel: string,
    /** Nota sulla parte cura (es. " (+8 cura)" della versione a 2 azioni): sta accanto alla cura, non al danno. */
    healingNote = '',
    /** Etichetta della cura: serve solo quando i due rami hanno un tipo diverso (Castigazione Divina: cura «vuoto» accanto al danno «spirituale») */
    healingLabel = '',
): string {
    if (r.healing && r.damage && r.healing !== r.damage) {
        const typeOf = (f: string) => /\s([a-z][a-z -]*)/i.exec(f)?.[1]?.trim();
        // Without a damage label (the field around it already says «Damage») the healing branch is always named, or the two formulas could not be told apart
        const labelled = healingLabel && (r.healingIsOwnFormula || !damageLabel || typeOf(r.healing) !== typeOf(r.damage)) ? `${healingLabel}: ` : '';
        return `${labelled}${localize(r.healing)}${healingNote} · ${damageLabel ? `${damageLabel}: ` : ''}${localize(r.damage)}`;
    }
    return r.damage ? `${localize(r.damage)}${healingNote}` : '';
}

/**
 * Applica un bonus (o penalità) ai danni al primo danno diretto della formula ("2d6 fire" + 2 → "2d6+2 fire").
 * I danni persistenti e da schizzo non lo ricevono; con `healing` la formula resta com'è (la guarigione non è un danno).
 * Il bonus va prima del tipo di danno, come fa già il Psichico con la Psiche scatenata.
 */
export function applySpellDamageBonus<T extends string | null | undefined>(damage: T, bonus: number, opts: { healing?: boolean } = {}): T {
    if (!damage || !bonus || opts.healing) return damage;
    const parts = (damage as string).split(/\s+\+\s+/);
    const at = findDirectDamagePart(parts);
    if (at === -1) return damage;
    parts[at] = adjustSpellPart(parts[at], bonus);
    return parts.join(' + ') as T;
}

function adjustSpellPart(part: string, bonus: number): string {
    const m = part.trim().match(/^(?:(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?|(\d+))\s*(.*)$/);
    if (!m) return part;
    const [, count, size, sign, flat, onlyFlat, rest] = m;
    const tail = rest ? ` ${rest}` : '';
    if (onlyFlat !== undefined) return `${Math.max(0, parseInt(onlyFlat, 10) + bonus)}${tail}`;
    const total = (flat ? (sign === '-' ? -1 : 1) * parseInt(flat, 10) : 0) + bonus;
    return `${count}d${size}${total === 0 ? '' : total > 0 ? `+${total}` : `${total}`}${tail}`;
}

/**
 * Numeri e segnalazioni della scheda incantesimi calcolati PER FONTE (SR17, lotto 3 di SR7): funzioni pure che SpellsPanel e SpellRow
 * chiamano al posto di leggere il blocco unico `character.spellcasting` (che per chi ha più fonti è solo il segnaposto neutro, B419).
 *
 * Regola (Player Core p.403 e p.298): caratteristica, grado e tradizione variano da una fonte all'altra; un incantesimo di focalizzazione usa la
 * fonte che lo concede, un incantesimo innato la sua tradizione (Perfect Ki alza solo gli occulti).
 */

import type { AbilityName, ArchetypeSpellcastingEntry, Character } from '../types/character';
import { bondedSpellIds } from './animistApparitions';
import { getSpellGrantingItem } from '../data/spellGrantingItems';
import { classViewOf } from './classFeatureOf';
import { getKineticistElements } from './kineticistElements';
import { getImpulseAttackBreakdown, getImpulseAttackExistingBonuses } from './impulseRollModifiers';
import { getImpulseProficiencyRankForLevel } from './impulsePanelState';
import { calculateClassDCWithConditions } from './classProficiency';
import type { ExistingBonuses } from './optionalRollStore';
import { isClericArchetype, isTraditionMismatch } from './archetypeSpellFlags';
import { isSacredListSpell } from './sacredSpells';
import { isFacelessTricksterSpell } from './facelessTrickster';
import { getFocusSpellSource, type SpellSourceStats, type SpellTradition } from './spellSources';
import { getSpellcastingStats, type SpellcastingStats } from './spellStats';
import { getSpellAttackExistingBonuses } from './spellRollModifiers';
import { getArmor, getGear, getShields, getSpellById, getWeapons } from '../data/pf2e-loader';
import { readInnateCast, type ItemInnateCast } from '../data/itemSpells/innateText';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';

export interface FocusSpellStats extends SpellcastingStats {
    /** Fonte che concede l'incantesimo; `undefined` = nessuna fonte propria, valgono i numeri del blocco. */
    source?: SpellSourceStats;
}

/**
 * Attacco/CD di un incantesimo di focalizzazione: quelli della sua fonte (devozione, talento focus, classe). Senza fonte, il blocco
 * (comportamento di prima). Intestazione, riga e finestra dadi chiamano questa stessa funzione.
 */
export function getFocusSpellStats(character: Character, spellId: string): FocusSpellStats {
    const source = getFocusSpellSource(character, spellId);
    if (!source) return getSpellcastingStats(character, { kind: 'class' });
    return { ...getSpellcastingStats(character, { kind: 'source', source }), source };
}

export interface FocusStatsGroup {
    /** Id della fonte (`devotion:...`, `focus-feat:...`, `class`...), `block` se gli incantesimi non hanno una fonte propria. */
    key: string;
    tradition?: SpellTradition;
    stats: SpellcastingStats;
    spellIds: string[];
}

/**
 * Gli incantesimi di focalizzazione raggruppati per fonte, con i numeri di ognuna: una riga di intestazione per gruppo. Ordine = primo incantesimo.
 * SR21: fonti diverse con gli stessi valori (tradizione + caratteristica + grado: Perfect Ki Adept ed Expert) condividono una sola
 * riga; la chiave resta quella della prima fonte. Senza fonte propria vale il gruppo `block`.
 */
export function getFocusStatsGroups(character: Character, spellIds: readonly string[]): FocusStatsGroup[] {
    const groups: FocusStatsGroup[] = [];
    const signatures = new Map<FocusStatsGroup, string>();
    for (const id of spellIds) {
        const st = getFocusSpellStats(character, id);
        const key = st.source?.id ?? 'block';
        const signature = st.source ? `${st.source.tradition}|${st.keyAbility}|${st.proficiency}` : 'block';
        const existing = groups.find(g => g.key === key || signatures.get(g) === signature);
        if (existing) {
            if (!existing.spellIds.includes(id)) existing.spellIds.push(id);
            continue;
        }
        const group: FocusStatsGroup = { key, tradition: st.source?.tradition, stats: st, spellIds: [id] };
        groups.push(group);
        signatures.set(group, signature);
    }
    return groups;
}

export interface InnateStripRow {
    key: string;
    /** Tradizioni coperte dalla riga; mostrate solo se le righe sono più d'una. */
    traditions: SpellTradition[];
    stats: SpellcastingStats;
}

/**
 * Righe di intestazione degli innati con Carisma (o la caratteristica di default della fonte): una sola riga se tutte le tradizioni
 * danno lo stesso grado, una per grado se differiscono (es. occulta con Perfect Ki esperto accanto a una divina addestrata).
 * Senza voci con tradizione resta la riga unica di prima.
 */
export function getInnateStripRows(
    character: Character,
    entries: ReadonlyArray<{ tradition?: SpellTradition; keyAbility?: AbilityName; mythicProficiency?: boolean }>,
): InnateStripRow[] {
    const traditions: SpellTradition[] = [];
    // Solo voci mitiche: i loro numeri stanno nella striscia a sé (getInnateOwnStripRows), quella comune non descriverebbe nessuna riga
    if (entries.length > 0 && entries.every(e => e.mythicProficiency)) return [];
    for (const e of entries) {
        if ((e.keyAbility && e.keyAbility !== 'cha') || e.mythicProficiency) continue; // le fonti con numeri propri hanno la loro riga
        if (e.tradition && !traditions.includes(e.tradition)) traditions.push(e.tradition);
    }
    if (traditions.length === 0) return [{ key: 'innate', traditions: [], stats: getSpellcastingStats(character, { kind: 'innate' }) }];
    const rows: InnateStripRow[] = [];
    for (const tradition of traditions) {
        const stats = getSpellcastingStats(character, { kind: 'innate', tradition });
        const same = rows.find(r => r.stats.proficiency === stats.proficiency);
        if (same) same.traditions.push(tradition);
        else rows.push({ key: `innate:${tradition}`, traditions: [tradition], stats });
    }
    return rows;
}

export interface InnateOwnStripRow<T> {
    key: string;
    tradition: SpellTradition;
    /** La riga da cui si prende il nome della fonte */
    row: T;
    /** Competenza mitica (10 + livello) invece del grado degli innati */
    mythic: boolean;
    stats: SpellcastingStats;
}

/** Gli innati con numeri propri: un'altra caratteristica (Esoterica: Int) o la competenza mitica (Avenging Runelord), una striscia per tradizione */
export function getInnateOwnStripRows<T extends { tradition?: SpellTradition; keyAbility?: AbilityName; mythicProficiency?: boolean }>(
    character: Character, entries: ReadonlyArray<T>,
): InnateOwnStripRow<T>[] {
    return (['divine', 'occult', 'arcane', 'primal'] as const).flatMap(tradition => {
        const other = entries.find(i => i.keyAbility && i.keyAbility !== 'cha' && i.tradition === tradition && !i.mythicProficiency);
        const mythic = entries.find(i => i.mythicProficiency && i.tradition === tradition);
        return [other, mythic].filter((row): row is T => !!row).map(row => ({
            key: `innate-stats-${tradition}${row.mythicProficiency ? '-mythic' : ''}`,
            tradition, row, mythic: !!row.mythicProficiency,
            stats: getSpellcastingStats(character, { kind: 'innate', keyAbility: row.keyAbility, tradition: row.tradition, mythicProficiency: row.mythicProficiency }),
        }));
    });
}

/**
 * Una riga di incantesimo con una tradizione che non è quella della sua fonte? Vale solo dove il blocco appartiene a una dedica
 * (`archetypeCasting`: la tradizione della dedica è l'elenco da cui si scelgono gli incantesimi, e gli incantesimi scelti sotto
 * un'altra tradizione restano segnalati). Per una riga focus la tradizione è quella della sua fonte, non quella del blocco:
 * un focus divino (Lay on Hands) di un PG con dedica arcana non va segnato.
 */
export function spellRowTraditionMismatch(
    character: Character,
    spell: { id: string; traditions?: readonly string[] },
    isFocus: boolean,
    entry?: ArchetypeSpellcastingEntry,
): boolean {
    const sc = character.spellcasting;
    const archetype = entry?.archetype ?? sc?.archetypeCasting;
    if (!archetype || isSacredListSpell(character, spell.id) || (!isFocus && isFacelessTricksterSpell(character, spell.id, entry))) return false;
    const tradition = entry?.tradition ?? (isFocus ? getFocusSpellSource(character, spell.id)?.tradition : undefined) ?? sc?.tradition;
    return isTraditionMismatch(spell.traditions, tradition, isClericArchetype(archetype))
        && (isFocus || !bondedSpellIds(character, entry).has(spell.id));
}

export interface ItemRowStats {
    /** Assente: l'oggetto stampa solo la CD, l'attacco resta quello dell'incantatore */
    attack?: number;
    dc: number;
    /** I bonus tipizzati già dentro `attack`: nessuno per il numero stampato */
    existingAttackBonuses: ExistingBonuses;
    /** Solo per un incantesimo che l'oggetto chiama innato: la sua caratteristica, che vale anche per il danno */
    keyAbility?: AbilityName;
    keyMod?: number;
}

/** «oggetto|incantesimo» → come il testo dell'oggetto lo dà (i dati non cambiano: si legge una volta) */
const innateCasts = new Map<string, ItemInnateCast | undefined>();

function innateCastOf(itemId: string, spellId: string): ItemInnateCast | undefined {
    const key = `${itemId}|${spellId}`;
    if (!innateCasts.has(key)) {
        const spell = getSpellGrantingItem(itemId) && getSpellById(spellId);
        const text = spell && [getGear, getWeapons, getShields, getArmor].map(list => list().find(i => i.id === itemId)).find(i => !!i)?.rawDescription;
        innateCasts.set(key, spell && text ? readInnateCast(text, spell.name) : undefined);
    }
    return innateCasts.get(key);
}

/** Il modificatore d'attacco del Colpo con questa arma impugnata, come lo scrive la linguetta Armi (senza penalità multipla) */
function getItemStrikeAttack(character: Character, itemId: string): number | undefined {
    const strike = getEquippedStrikeItems(character, getWeapons()).find(i => i.id === itemId);
    return strike && getStrikeLine(character, strike, { language: 'en', t: key => key }).baseAttackBonus;
}

/**
 * Attacco / CD di un incantesimo «concesso da un oggetto» che stampa numeri propri (Gate Attenuator, Cappello del Trovatore): la riga li scrive e la
 * finestra dei dadi li tira. `undefined` = nessun numero proprio: valgono attacco e CD dell'incantatore (GM Core, «Casting Spells from a Wand»:
 * «use your spell attack modifier and spell DC»). Gate Attenuator: «If you're a kineticist and the spell's element matches one of your kinetic
 * elements, you can use your impulse attack modifier instead of the spell attack modifier or your impulse DC instead of the spell DC»: vale il più alto.
 * Un incantesimo che il testo dell'oggetto chiama innato (Hunter's Brooch) ha i numeri degli innati, non quelli della classe (Player Core p. 298-299):
 * Carisma, addestrato, esperto dal 12°. Vale il numero stampato, se l'oggetto ne ha uno per quell'incantesimo.
 */
export function getItemRowStats(character: Character, itemId: string, spellId: string): ItemRowStats | undefined {
    const printed = getPrintedRowStats(character, itemId, spellId);
    const innate = printed ? undefined : innateCastOf(itemId, spellId);
    if (!innate) return printed;
    const { spellAttack, spellDC, keyAbility, keyMod } = getSpellcastingStats(character, { kind: 'innate', tradition: innate.tradition });
    return { attack: spellAttack, dc: spellDC, existingAttackBonuses: getSpellAttackExistingBonuses(character, keyAbility), keyAbility, keyMod };
}

function getPrintedRowStats(character: Character, itemId: string, spellId: string): ItemRowStats | undefined {
    const printed = getSpellGrantingItem(itemId)?.printedStats;
    if (!printed) return undefined;
    if (printed.fromStrike) {
        const strike = getItemStrikeAttack(character, itemId);
        if (strike === undefined) return undefined;
        return printed.fromStrike === 'attack'
            ? { attack: strike, dc: getSpellcastingStats(character).spellDC, existingAttackBonuses: [] }
            : { dc: 10 + strike, existingAttackBonuses: [] };
    }
    if (printed.ownDc) {
        const classDc = calculateClassDCWithConditions(character, [])?.value;
        const spellDc = getSpellcastingStats(character).spellDC;
        const dc = printed.ownDc === 'class' ? classDc ?? spellDc : Math.max(classDc ?? spellDc, spellDc);
        return { dc, existingAttackBonuses: [] };
    }
    const printedDc = typeof printed.dc === 'object' ? printed.dc[spellId] : printed.dc;
    if (printedDc === undefined && (typeof printed.dc === 'object' || printed.attack === undefined)) return undefined;
    // Spellhearts: «you can use your own spell attack modifier or spell DC if it's higher», cantrips only; an item that prints only the attack leaves the DC to the caster
    const orOwn = !!printed.ownIfHigherForCantrips && !!getSpellById(spellId)?.traits.includes('cantrip');
    const own = orOwn || printedDc === undefined ? getSpellcastingStats(character) : undefined;
    const dc = printedDc === undefined ? own!.spellDC : orOwn ? Math.max(printedDc, own!.spellDC) : printedDc;
    const out: ItemRowStats = { attack: printed.attack, dc, existingAttackBonuses: [] };
    if (orOwn && out.attack !== undefined && own!.spellAttack > out.attack) {
        out.attack = own!.spellAttack;
        // the typed bonuses already inside the caster's number, for the ticks of the dice window
        out.existingAttackBonuses = getSpellAttackExistingBonuses(character, own!.keyAbility);
    }
    const element = character.equipment?.find(i => i.id === itemId)?.spellGrant?.selectedChoice;
    // the Kineticist as the first or the Dual Class second class: its elements, impulse attack and class DC (classFeatureOf.ts)
    const kineticist = classViewOf(character, 'Kineticist');
    if (!printed.impulseForMatchingElement || !element || !kineticist || !getKineticistElements(kineticist).includes(element)) return out;
    const impulse = getImpulseAttackBreakdown(kineticist, getImpulseProficiencyRankForLevel(kineticist.level || 1)).total;
    if (out.attack !== undefined && impulse > out.attack) {
        out.attack = impulse;
        // the same bonuses, read by the spell attack roll: its ticks must see them
        out.existingAttackBonuses = getImpulseAttackExistingBonuses(kineticist).map(b => ({ ...b, selector: 'spell-attack' as const }));
    }
    out.dc = Math.max(out.dc, calculateClassDCWithConditions(kineticist, ['con'])?.value ?? out.dc);
    return out;
}

/**
 * La sezione «Concessi da oggetti» scrive attacco e CD dell'incantatore (scheda e stampa)? Sì se almeno una riga non ha numeri propri e
 * l'intestazione con quei numeri non c'è già (`headerShown` = niente striscia degli innati e non è un lanciatore di classe).
 */
export function showsItemCasterStats(character: Character, rows: ReadonlyArray<{ itemId: string; spell: { id: string }; noRolls?: boolean }>, headerShown: boolean): boolean {
    return !headerShown && rows.some(r => !r.noRolls && !getItemRowStats(character, r.itemId, r.spell.id));
}

/** Tradizione mostrata nell'avviso della riga (la stessa che `spellRowTraditionMismatch` ha confrontato). */
export function spellRowTradition(character: Character, spellId: string, isFocus: boolean): string | undefined {
    const sc = character.spellcasting;
    return (isFocus ? getFocusSpellSource(character, spellId)?.tradition : undefined) ?? sc?.tradition;
}

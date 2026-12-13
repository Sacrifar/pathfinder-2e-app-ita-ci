/**
 * Exemplar: effetti dell'Immanenza degli ikon e dei talenti ikon sui Colpi.
 *
 * L'immanenza dell'ikon vale solo mentre la scintilla e' nell'ikon e non e' stata espulsa dalla Trascendenza
 * (isSparkIn, exemplarSpark.ts). Tutto e' ricalcolato da zero: niente viene salvato.
 *
 * - Bonus di stato/circostanza (Scar of the Survivor, Gaze Sharp as Steel, Victor's Wreath, Sandals, Aegis, Bands...):
 *   buff (`character.buffs`) ricostruiti ad ogni ricalcolo; quelli che valgono solo contro un tipo di attacco o per
 *   certe azioni hanno una `condition` e sono modificatori opzionali sul tiro (mai sempre attivi).
 * - Resistenze (Skin Hard as Horn, Pelt of the Beast, Bands of Imprisonment): mezzo livello (scelta giornaliera).
 * - Ikon d'arma: danni spirituali per dado dell'arma legata (exemplarIkons.weaponItems); senza arma legata il danno e'
 *   un modificatore opzionale spuntato sul Colpo (mai sempre attivo).
 * - Talenti ikon con interruttore (Mated Birds: rejoin-in-flight; Eternity-Incinerating Blaze: burn-out-of-time):
 *   i dadi si applicano al Colpo solo con l'interruttore acceso (pannello situazionale), sull'arma legata all'ikon in cui
 *   il talento e' impresso (o come opzionale se non c'e' un'arma legata).
 *
 * NON modellato: il divieto di cumulo di stessi bonus di tipo diverso e' gestito dai totali generali; il costo di
 * Interagire per Horn of Plenty / Shadow Sheath e gli elisir giornalieri; Fetching Bangles (aura mentale con TS dei nemici).
 */
import type { Buff, Character } from '../types/character';
import type { Resistance } from '../types/character';
import { EXEMPLAR_IKONS, getIkonById, getUsableIkonIds } from './exemplarIkons';
import { getEffectiveToggles } from './situationalToggles';
import { getActiveImbues, getImbueDef, getImbuedIkonId, getOwnedImbueFeats, isHandwrapsLink, isIkonWeapon, isSparkIn, isSparkInOrJustCastOut, strikeCouldBeIkonWeapon, strikeKey } from './exemplarSpark';
import { isExemplarCharacter } from './exemplarStrikes';
import type { OptionalRollModifier } from './situationalEffects';
import { ensureGrantedFeats } from './ensureGrantedFeat';
import { getActiveFeats } from './featSlotUsage';
import { damageTypeIt, persistentDamageIt } from '../data/damageTypes';
import { localizeSourceName } from './sourceNameLabel';

export const IKON_BUFF_SOURCE = 'exemplar-ikon-immanence';

export const IKON = {
    skin: 'GyvVXuL0fDaNsa93', scar: '9mYcuun58wYNL1Ci', gaze: 'hfn5w8ZuI22vfimn', spot: 'Em5gwwyVHql9cSW2',
    wreath: 'pHUi7KCh1DH5pxMe', sandals: '6dtTNqL4SdPFKOrh', belt: 'iecFmUwSrytQNwoE', pelt: 'Wy6vSjm588txUFFv',
    aegis: 'lJAQPRT2t8IABR4v', bands: 'N1hWQx0IuKWjZ2dn', hands: 'MhM6u4Stl0jV6CF2', sheath: 'ktgzHtKoeUZ5H8KA',
    bow: 'Jm8L7uSM01pJxSiW', starshot: 'LC8i3ZJjhhKEHSLI', breaker: 'jpS7wcMnBXK1rS4J', branch: 'ndSCXO9Dg57fmZIY',
    harvest: 'HhDQOylStcEVZCNg', blade: 'o8Q7wWx2oKvKMi1s', barrow: 'LfgeEJgJdA8WAKV8',
} as const;

function halfLevel(character: Character): number {
    // Metà livello arrotondata per difetto, senza minimo (War of Immortals r. 1958): 0 al 1° livello
    return Math.floor((character.level || 1) / 2);
}

/** Ikon (id) la cui immanenza e' attiva ora, o undefined. */
export function getImmanentIkonId(character: Character): string | undefined {
    if (!isExemplarCharacter(character)) return undefined;
    const active = character.exemplarIkons?.activeIkon;
    if (!active || !getUsableIkonIds(character).includes(active)) return undefined;
    return isSparkIn(character, active) ? active : undefined;
}

/** Buff dell'immanenza dell'ikon con la scintilla (ricostruiti ad ogni ricalcolo). */
/** Nome del buff di penalità di Warped by Rage (EN, salvato sul personaggio) e la sua forma italiana (solo visualizzazione). */
export const WARPED_BY_RAGE_BUFF_NAME = 'Warped by Rage (Enlarge: Clumsy 1)';
export const WARPED_BY_RAGE_BUFF_NAME_IT = 'Distorto dalla Furia (Ingrandire: Maldestro 1)';
/** Warped by Rage (immanenza): Enlarge di 4o rango attivo se il talento e' impresso nell'ikon con la scintilla e non rinunci. */
export function isWarpedByRageActive(character: Character): boolean {
    if (!isExemplarCharacter(character) || character.exemplarIkons?.warpedForgone) return false;
    const def = getImbueDef('warped-by-rage');
    // Posseduto = voce di character.feats[] con livello <= quello del personaggio (livello della voce, non del dato)
    if (!def || !getOwnedImbueFeats(character).includes(def)) return false;
    const ikonId = getImbuedIkonId(character, def);
    return !!ikonId && isSparkIn(character, ikonId);
}

/** Nome inglese dell'epiteto (chiave di ricerca del nome italiano, non un testo mostrato) */
const RESTLESS_EPITHET_NAME = 'Restless as the Tide';

/**
 * Nome italiano di una voce fissa del danno del Colpo (`getExemplarStrikeEffects().flat`): «Gleaming Blade (splash)» → «Lama Scintillante (da schizzo)»,
 * «Warped by Rage (Enlarge)» → «Distorto dalla Furia (Ingrandire)». `undefined` se il nome non è di una voce dell'Esemplare (il chiamante tiene il suo).
 */
export function exemplarFlatNameIt(name: string): string | undefined {
    if (name === 'Warped by Rage (Enlarge)') return 'Distorto dalla Furia (Ingrandire)';
    const m = /^(.*?)( \(splash\))?( \(persistent\))?$/.exec(name);
    const ikon = m && (m[2] || m[3] || EXEMPLAR_IKONS.some(i => i.name === m[1])) ? EXEMPLAR_IKONS.find(i => i.name === m[1]) : undefined;
    return ikon?.nameIt ? `${ikon.nameIt}${m![2] ? ' (da schizzo)' : ''}${m![3] ? ' (persistente)' : ''}` : undefined;
}

export function getExemplarImmanenceBuffs(character: Character): Buff[] {
    const out: Buff[] = [];
    // Warped by Rage: Huge (Enlarge 4th rank), Clumsy 1 -> -1 to Dex-based AC, Reflex, attacks and skills
    if (isWarpedByRageActive(character)) {
        const pen = (selector: Buff['selector']): void => {
            out.push({ id: `${IKON_BUFF_SOURCE}:warped-by-rage:${selector}`, name: WARPED_BY_RAGE_BUFF_NAME, bonus: -1, type: 'penalty', selector, source: IKON_BUFF_SOURCE });
        };
        for (const s of ['ac', 'reflex', 'dex-attack', 'skill-acrobatics', 'skill-stealth', 'skill-thievery'] as const) pen(s);
    }
    const ikonId = getImmanentIkonId(character);
    if (!ikonId) return out;
    const name = getIkonById(ikonId)?.name ?? 'Ikon';
    const add = (key: string, bonus: number, type: Buff['type'], selector: Buff['selector'], condition?: string) =>
        out.push({ id: `${IKON_BUFF_SOURCE}:${ikonId}:${key}`, name: `${name} (immanence)`, bonus, type, selector, source: IKON_BUFF_SOURCE, ...(condition ? { condition } : {}) });
    switch (ikonId) {
        case IKON.scar: add('fort', 1, 'status', 'fortitude'); break;
        case IKON.gaze:
            add('perception', 1, 'status', 'perception');
            add('ac-ranged', 2, 'status', 'ac', 'against ranged attacks');
            break;
        case IKON.spot: add('ac-melee', 1, 'circumstance', 'ac', 'against melee attacks (enemies take -1 to melee attack rolls against you)'); break;
        case IKON.wreath: add('attack', 1, 'status', 'attack'); break;
        case IKON.sandals: add('speed', 10, 'status', 'speed'); break;
        case IKON.belt: add('athletics', 1, 'circumstance', 'skill-athletics', 'Disarm, Grapple, Shove or Trip (or saves to resist them)'); break;
        case IKON.aegis: add('ac', 1, 'status', 'ac'); break;
        case IKON.bands: add('will', 1, 'status', 'will'); break;
        default: break;
    }
    return out;
}

/** Resistenze dell'immanenza (mezzo livello): Skin Hard as Horn, Pelt of the Beast, Bands of Imprisonment. */
export function getExemplarImmanenceResistances(character: Character): Array<Pick<Resistance, 'id' | 'type' | 'value' | 'exceptions'> & { sourceName: string; sourceNameIt?: string }> {
    const ikonId = getImmanentIkonId(character);
    if (!ikonId) return [];
    const value = halfLevel(character);
    // Resistenza 0 (1° livello): niente voce, la scheda non mostra «resistenza 0»
    if (value <= 0) return [];
    const choice = character.exemplarIkons?.dailyChoices?.[ikonId];
    const id = (t: string) => `derived:exemplar-ikon:${ikonId}:${t}`;
    if (ikonId === IKON.skin && choice && ['bludgeoning', 'piercing', 'slashing'].includes(choice)) {
        return [{ id: id(choice), type: choice, value, exceptions: ['critical hits'], sourceName: 'Skin Hard as Horn', sourceNameIt: getIkonById(ikonId)?.nameIt }];
    }
    if (ikonId === IKON.pelt && choice && ['cold', 'electricity', 'fire', 'poison', 'sonic'].includes(choice)) {
        return [{ id: id(choice), type: choice, value, sourceName: 'Pelt of the Beast', sourceNameIt: getIkonById(ikonId)?.nameIt }];
    }
    if (ikonId === IKON.bands) return [{ id: id('mental'), type: 'mental', value, sourceName: 'Bands of Imprisonment', sourceNameIt: getIkonById(ikonId)?.nameIt }];
    return [];
}

/** Arma usata per il Colpo (campi usati qui). */
export interface IkonStrikeWeapon {
    id?: string;
    /** The inventory entry of the Strike: what the linked weapon of an ikon is compared with */
    instanceId?: string;
    name: string;
    traits: string[];
    range: number | null;
    /** Numero di dadi di danno dell'arma (base + striking) */
    damageDice?: number;
    /** Danno base dell'arma ("1d8"): da qui il tipo di dado */
    damage?: string;
}

/** Danni spirituali per dado dell'arma: [fissi per dado, aggiuntivi opzionali] per ikon d'arma. */
const WEAPON_IKON_PER_DIE: Record<string, { perDie: number; splash?: boolean; persistent?: boolean }> = {
    [IKON.hands]: { perDie: 1, splash: true },
    [IKON.sheath]: { perDie: 2 },
    [IKON.bow]: { perDie: 1 },
    [IKON.starshot]: { perDie: 1, splash: true },
    [IKON.breaker]: { perDie: 2 },
    [IKON.branch]: { perDie: 2 },
    [IKON.harvest]: { perDie: 1, persistent: true },
    [IKON.blade]: { perDie: 2 },
    [IKON.barrow]: { perDie: 1 },
};

function dieOf(weapon: IkonStrikeWeapon): string {
    return weapon.damage?.match(/\d+(d\d+)/)?.[1] ?? 'd6';
}

/**
 * Relazione tra l'arma del Colpo e un ikon: legata, nessuna arma legata (opzionale) o arma diversa. Un legame salvato che non vale (voce tolta dallo
 * zaino, arma che l'ikon non ammette) resta «diversa» per ogni Colpo: il giocatore ha scelto un'arma, non si offre la spunta sulle altre
 */
function weaponLink(character: Character, ikonId: string, weapon: IkonStrikeWeapon): 'linked' | 'unlinked' | 'other' {
    const linked = character.exemplarIkons?.weaponItems?.[ikonId];
    // No weapon linked: a choice on the Strikes that could be the ikon's weapon, never on the others (the Fist for Gleaming Blade; QA wave 3 round 2)
    if (!linked || isHandwrapsLink(character, linked)) return strikeCouldBeIkonWeapon(character, ikonId, weapon) ? 'unlinked' : 'other';
    return isIkonWeapon(character, ikonId, strikeKey(weapon)) ? 'linked' : 'other';
}

/** The ikon a talent is imbued in ('' = owned but no ikon chosen yet), or undefined when the talent is not owned at this level */
function ownedImbueIkon(character: Character, slug: string): string | undefined {
    const def = getImbueDef(slug);
    if (!def) return undefined;
    const has = getActiveFeats(character).some(f => (f.featId === def.slug || f.featId === def.rawId) && (f.level ?? 1) <= (character.level || 1));
    return has && (character.level || 1) >= def.level ? (getImbuedIkonId(character, def) ?? '') : undefined;
}

/**
 * Flowing Spirit Strike (Gleaming Blade) and Heaven Rains an Ending (Infinite Blades Celestial Arrow), switch on: «all damage is dealt as spirit damage» / «all the
 * Strike's damage is spirit damage instead of its normal type» (War of Immortals, rr. 2001 and 1838): the Strike's base damage type becomes spirit. Read by
 * getEquippedStrikeItems, so the line, the roll and the breakdown all show it.
 */
export function isExemplarSpiritStrike(character: Character, weapon: IkonStrikeWeapon): boolean {
    if (!isExemplarCharacter(character)) return false;
    const toggles = getEffectiveToggles(character);
    const ranged = weapon.range !== null && weapon.range > 0;
    // Only the weapon LINKED to the ikon (Foundry: `item:tag:physical-ikon:<ikon>`): with no weapon linked, no weapon is the ikon's, so no Strike changes type
    if (toggles.has('flowing-spirit-strike') && !ranged && getUsableIkonIds(character).includes(IKON.blade) && isSparkInOrJustCastOut(character, IKON.blade)
        && weaponLink(character, IKON.blade, weapon) === 'linked') return true;
    if (toggles.has('heaven-rains-an-ending') && ranged) {
        const imbuedIkon = ownedImbueIkon(character, 'infinite-blades-celestial-arrow');
        return !!imbuedIkon && weaponLink(character, imbuedIkon, weapon) === 'linked';
    }
    return false;
}

export interface ExemplarStrikeEffects {
    flat: Array<{ name: string; value: number; damageType?: string; bonusType?: string }>;
    dice: Array<{ name: string; dice: string; damageType?: string }>;
    optional: OptionalRollModifier[];
}

/**
 * Effetti sul Colpo con questa arma: immanenza dell'ikon d'arma con la scintilla e talenti ikon con interruttore.
 */
export function getExemplarStrikeEffects(character: Character, weapon: IkonStrikeWeapon): ExemplarStrikeEffects {
    const result: ExemplarStrikeEffects = { flat: [], dice: [], optional: [] };
    if (!isExemplarCharacter(character)) return result;
    const diceCount = Math.max(1, weapon.damageDice ?? 1);
    const opt = (id: string, name: string, bonus: number, extra: Partial<OptionalRollModifier> = {}): void => {
        result.optional.push({ id: `exemplar:${id}`, name, bonus, bonusType: 'untyped', selectors: ['damage'], conditions: [], source: name, ...extra });
    };

    // --- Immanenza dell'ikon d'arma con la scintilla
    const ikonId = getImmanentIkonId(character);
    const per = ikonId ? WEAPON_IKON_PER_DIE[ikonId] : undefined;
    // Fracture Mountains (transcendence of Titan's Breaker): the immanence's spirit damage BECOMES 4 / 6 / 8 plus 1 / 2 / 3 extra weapon dice (read below, with the
    // spark in or out of the ikon: the action expels it); with the switch on, the plain immanence number of the breaker is not added a second time
    const fracturing = getEffectiveToggles(character).has('fracture-mountains') && getUsableIkonIds(character).includes(IKON.breaker) && isSparkInOrJustCastOut(character, IKON.breaker);
    if (ikonId && per && !(fracturing && ikonId === IKON.breaker)) {
        const ikon = getIkonById(ikonId)!;
        const link = weaponLink(character, ikonId, weapon);
        if (link !== 'other') {
            const value = per.perDie * diceCount;
            const label = `${ikon.name}${per.splash ? ' (splash)' : ''}${per.persistent ? ' (persistent)' : ''}`;
            // Persistent damage (Mortal Harvest: 1 persistent spirit per weapon die) is taken at the end of the target's turns: a roll of its own (the Strike's
            // «Persistent damage» buttons; no value, no damage type: never in the roll total). It applies on every Strike and, like normal damage, doubles on
            // a critical hit (Player Core: «can be doubled or halved based on the results of an attack roll»). The source is the bare ikon: the button prints the amount
            const extra: Partial<OptionalRollModifier> = per.persistent
                ? {
                    source: ikon.name,
                    sourceIt: ikon.nameIt,
                    persistentRoll: { base: String(value), multiplies: true, damageType: 'spirit', criticalOnly: false, nonCriticalOnly: false },
                    degreeNote: `+${value} persistent spirit damage (${value * 2} on a critical hit), taken at the end of the target's turns: not part of this roll's total`,
                    degreeNoteIt: `+${persistentDamageIt(String(value), ['spirit'])} (${value * 2} con un colpo critico), ${value === 1 ? 'subito a fine turno del bersaglio: non fa' : 'subiti a fine turno del bersaglio: non fanno'} parte del totale di questo tiro`,
                }
                : { damageType: 'spirit', sourceIt: `${ikon.nameIt}${per.splash ? ' (da schizzo)' : ''}: +${value} spirituale` };
            // Con arma legata il danno fisso si applica sempre; senza arma legata e' una scelta sul Colpo; il persistente sempre opzionale
            if (link === 'linked' && !per.persistent) result.flat.push({ name: label, value, damageType: 'spirit' });
            else opt(`ikon:${ikonId}:base`, per.persistent ? `${label}: ${value} spirit` : `${label}: +${value} spirit`, per.persistent ? 0 : value, extra);
            // `sourceIt`: il nome italiano della spunta (la riga sotto le carte mostra `source` in inglese senza)
            // Le etichette non ripetono la condizione né il critico: la riga della spunta li aggiunge da `conditions` e `critical`
            if (ikonId === IKON.sheath) opt(`ikon:${ikonId}:offguard`, `${ikon.name}: +${diceCount} spirit`, diceCount, { damageType: 'spirit', conditions: ['target is Off-Guard'], sourceIt: `${ikon.nameIt}: +${diceCount} spirituale` });
            if (ikonId === IKON.barrow) opt(`ikon:${ikonId}:half`, `${ikon.name}: +${2 * diceCount} spirit`, 2 * diceCount, { damageType: 'spirit', conditions: ['target is below half its maximum Hit Points'], sourceIt: `${ikon.nameIt}: +${2 * diceCount} spirituale` });
            if (ikonId === IKON.bow) opt(`ikon:${ikonId}:crit`, `${ikon.name}: ${diceCount}d4 instead of ${diceCount}`, -diceCount, { dice: `${diceCount}d4`, damageType: 'spirit', critical: true, sourceIt: `${ikon.nameIt}: ${diceCount}d4 invece di ${diceCount}` });
        }
    }

    const toggles = getEffectiveToggles(character);
    if (fracturing) {
        const link = weaponLink(character, IKON.breaker, weapon);
        if (link !== 'other' && !(weapon.range !== null && weapon.range > 0)) {
            const level = character.level || 1;
            const flat = level >= 18 ? 8 : level >= 10 ? 6 : 4;
            const extra = level >= 18 ? 3 : level >= 10 ? 2 : 1;
            const name = 'Fracture Mountains';
            if (link === 'linked') {
                result.flat.push({ name, value: flat, damageType: 'spirit' });
                result.dice.push({ name, dice: `${extra}${dieOf(weapon)}`, damageType: 'spirit' });
            } else {
                // no weapon linked to the breaker: the player ticks it on the Strike (never always on)
                opt('fracture-mountains:flat', `${name}: +${flat} spirit`, flat, { damageType: 'spirit', sourceIt: `${localizeSourceName(name, 'it')}: +${flat} spirituale` });
                opt('fracture-mountains:dice', `${name}: +${extra}${dieOf(weapon)} spirit`, 0, {
                    dice: `${extra}${dieOf(weapon)}`, damageType: 'spirit', sourceIt: `${localizeSourceName(name, 'it')}: +${extra}${dieOf(weapon)} spirituale`,
                });
            }
        }
    }
    // Flowing Spirit Strike (transcendence of Gleaming Blade): two Strikes, all damage spirit; the second takes -2 unless the blade is agile (a tick on the second Strike)
    if (toggles.has('flowing-spirit-strike') && getUsableIkonIds(character).includes(IKON.blade) && isSparkInOrJustCastOut(character, IKON.blade) && weaponLink(character, IKON.blade, weapon) !== 'other'
        && !(weapon.range !== null && weapon.range > 0) && !weapon.traits.includes('agile')) {
        result.optional.push({
            id: 'exemplar:flowing-spirit-strike:second', name: 'Flowing Spirit Strike: second Strike -2 (all damage becomes spirit)', bonus: -2,
            bonusType: 'penalty', selectors: ['attack'], conditions: [], source: 'Flowing Spirit Strike: second Strike, spirit damage',
            // the tick shows `sourceIt`/`source` after the value («-2 …»): the effect must be readable from the row (QA g2 ST2)
            sourceIt: `${localizeSourceName('Flowing Spirit Strike', 'it')}: secondo Colpo, danno spirituale`,
            nameIt: `${localizeSourceName('Flowing Spirit Strike', 'it')}: secondo Colpo −2 (tutti i danni diventano spirituali)`,
        });
    }
    // --- Talenti ikon con interruttore: i dadi valgono per l'arma legata all'ikon in cui il talento e' impresso
    const ownedImbue = (slug: string): string | undefined => ownedImbueIkon(character, slug);
    const apply = (slug: string, toggle: string, name: string, dice: Array<{ dice: string; damageType?: string }>, requires?: (w: IkonStrikeWeapon) => boolean): void => {
        const imbuedIkon = ownedImbue(slug);
        if (imbuedIkon === undefined || !toggles.has(toggle)) return;
        if (requires && !requires(weapon)) return;
        // Senza ikon impresso scelto non si sa su quale arma: opzionale; con ikon impresso vale la sua arma legata
        let link = imbuedIkon ? weaponLink(character, imbuedIkon, weapon) : 'unlinked';
        // Mated Birds puo' essere impresso in due ikon d'arma separati (imbues[slug + ':2']): vale l'arma di uno dei due
        const second = character.exemplarIkons?.imbues?.[`${slug}:2`];
        if (link === 'other' && second && getUsableIkonIds(character).includes(second)) link = weaponLink(character, second, weapon);
        if (link === 'other') return;
        for (const d of dice) {
            if (link === 'linked') result.dice.push({ name, dice: d.dice, damageType: d.damageType });
            else opt(`feat:${slug}:${d.damageType ?? 'dice'}`, `${name}: +${d.dice}${d.damageType ? ` ${d.damageType}` : ''}`, 0, {
                dice: d.dice,
                ...(d.damageType ? { damageType: d.damageType } : {}),
                sourceIt: `${localizeSourceName(name, 'it')}: +${d.dice}${d.damageType ? ` ${damageTypeIt(d.damageType) ?? d.damageType}` : ''}`,
            });
        }
    };
    const thrown = (w: IkonStrikeWeapon): boolean => w.traits.some(t => t === 'thrown' || /^thrown-\d+$/.test(t));
    // Mated Birds in Paired Flight (Rejoin in Flight): un dado dell'arma in piu' con le armi da lancio
    apply('mated-birds-in-paired-flight', 'rejoin-in-flight', 'Mated Birds in Paired Flight', [{ dice: `1${dieOf(weapon)}` }], thrown);
    // Eternity-Incinerating Blaze (Burn out of Time): 3d8 spirito + 3d8 vuoto
    apply('eternity-incinerating-blaze', 'burn-out-of-time', 'Eternity-Incinerating Blaze', [{ dice: '3d8', damageType: 'spirit' }, { dice: '3d8', damageType: 'void' }]);

    // Infinite Blades Celestial Arrow (Heaven Rains an Ending): Colpo a distanza con penalita' -2, tutti i danni spirito
    if (toggles.has('heaven-rains-an-ending') && weapon.range !== null && weapon.range > 0) {
        const imbuedIkon = ownedImbue('infinite-blades-celestial-arrow');
        const link = imbuedIkon === undefined ? 'other' : imbuedIkon ? weaponLink(character, imbuedIkon, weapon) : 'unlinked';
        if (link !== 'other') {
            result.optional.push({
                id: 'exemplar:feat:infinite-blades:attack', name: 'Heaven Rains an Ending: -2 to the ranged Strike (all damage becomes spirit)', bonus: -2,
                bonusType: 'penalty', selectors: ['ranged-attack'], conditions: [], source: 'Heaven Rains an Ending: ranged Strike, spirit damage',
                // la spunta mostra «-2 » + `sourceIt`/`source`: l'effetto si legge dalla riga (QA g2 ST2); il registro dei tiri legge `nameIt`
                sourceIt: `${localizeSourceName('Heaven Rains an Ending', 'it')}: Colpo a distanza, danno spirituale`,
                nameIt: `${localizeSourceName('Heaven Rains an Ending', 'it')}: −2 al Colpo a distanza (tutti i danni diventano spirituali)`,
            });
        }
    }

    // Warped by Rage: +4 status bonus to melee Strike damage (Enlarge, 4th rank)
    if (isWarpedByRageActive(character) && !(weapon.range !== null && weapon.range > 0)) {
        result.flat.push({ name: 'Warped by Rage (Enlarge)', value: 4, bonusType: 'status' });
    }
    // Trascendenza usata (scintilla espulsa dall'ikon): A Moment Unending e Break Free, a scelta sul tiro
    const ex = character.exemplarIkons;
    if (ex?.sparkCastOut && ex.transcendedIkon === IKON.gaze && getUsableIkonIds(character).includes(IKON.gaze)) {
        const level = character.level || 1;
        const n = level >= 18 ? 3 : level >= 10 ? 2 : 1;
        opt('transcend:gaze', `A Moment Unending: +${n}d6 precision (next successful Strike)`, 0, {
            dice: `${n}d6`, bonusType: 'precision',
            sourceIt: `${localizeSourceName('A Moment Unending', 'it')}: +${n}d6 di precisione (prossimo Colpo che va a segno)`,
        });
    }

    // Restless as the Tide (epiteto di dominio): su un Colpo critico, danni contundenti ad area = numero di dadi dell'arma
    if (character.exemplarEpithets?.dominion === 'restless-as-the-tide' && (character.level || 1) >= 7) {
        opt('epithet:restless-as-the-tide', `Restless as the Tide: splash (+${diceCount} bludgeoning)`, diceCount, {
            damageType: 'bludgeoning', critical: true,
            sourceIt: `${localizeSourceName(RESTLESS_EPITHET_NAME, 'it')}: danni da schizzo (+${diceCount} contundenti)`,
        });
    }
    return result;
}

/** Passo di ricalcolo: ricostruisce da zero i buff dell'immanenza (prima del passo Speed). */
export function applyExemplarImmanenceBuffs(character: Character): Character {
    const before = character.buffs || [];
    const rest = before.filter(b => b.source !== IKON_BUFF_SOURCE);
    const out = getExemplarImmanenceBuffs(character);
    if (out.length === 0 && rest.length === before.length) return character;
    return { ...character, buffs: [...rest, ...out] };
}

/**
 * Branched Tree of Pain (immanenza): un 19 naturale e' un critico se sarebbe un successo (nessun bersaglio sulla scheda:
 * segnalato sul dado come il 20, il giocatore controlla che il Colpo riesca). Vale per l'arma legata all'ikon impresso
 * (perforante o tagliente) mentre la scintilla e' nell'ikon.
 */
export function getExemplarCritThreshold(character: Character, weapon: Pick<IkonStrikeWeapon, 'instanceId'> & { id?: string; damageType?: string }): number | undefined {
    if (!isExemplarCharacter(character)) return undefined;
    const def = getImbueDef('branched-tree-of-pain');
    // Posseduto = voce con livello <= livello del personaggio (livello della voce, non del dato)
    if (!def || !getOwnedImbueFeats(character).includes(def)) return undefined;
    const ikonId = getImbuedIkonId(character, def);
    if (!ikonId || !isSparkIn(character, ikonId)) return undefined;
    if (!isIkonWeapon(character, ikonId, strikeKey(weapon))) return undefined;
    const type = (weapon.damageType ?? '').toLowerCase();
    return ['piercing', 'slashing', 'p', 's'].includes(type) ? 19 : undefined;
}

/** Modificatori opzionali sulle prove (non sui Colpi) dati dalla Trascendenza appena usata. */
export function getExemplarRollModifiers(character: Character): OptionalRollModifier[] {
    const ex = character.exemplarIkons;
    if (!isExemplarCharacter(character) || !ex?.sparkCastOut) return [];
    if (ex.transcendedIkon === IKON.bands && getUsableIkonIds(character).includes(IKON.bands)) {
        return [{
            id: 'exemplar:transcend:break-free', name: 'Break Free: +2 status to the Escape check', bonus: 2, bonusType: 'status',
            selectors: ['skill-athletics', 'skill-acrobatics'], conditions: ['Escape (Break Free)'], source: 'Break Free (Bands of Imprisonment)',
            sourceIt: `${localizeSourceName('Break Free', 'it')} (${getIkonById(IKON.bands)?.nameIt ?? 'Bands of Imprisonment'})`,
            nameIt: `${localizeSourceName('Break Free', 'it')}: +2 di stato alla prova di Fuggire`,
        }];
    }
    return [];
}

export const EXEMPLAR_SHIELD_BLOCK_GRANT = 'class:exemplar:shield-block';

/**
 * Shield Block (class feature di livello 1 dell'Esemplare, GrantItem del talento generale): concesso automaticamente
 * e rimosso se si cambia classe. Idempotente (stesso oggetto se non cambia nulla); non duplica un Shield Block gia' preso.
 */
export function ensureExemplarShieldBlock(character: Character): Character {
    const feats = character.feats || [];
    // slug/_id, copia propria ridondante solo se a livello <= 1 e ricostruzione della voce concessa: ensureGrantedFeats
    const wanted = isExemplarCharacter(character) ? [{ slug: 'shield-block', rawIds: ['jM72TjJ965jocBV8'], level: 1, slotType: 'general' as const }] : [];
    const next = ensureGrantedFeats(feats, EXEMPLAR_SHIELD_BLOCK_GRANT, wanted, character);
    return next === feats ? character : { ...character, feats: next };
}

export const EXEMPLAR_LEAP_GRANT = 'class:exemplar:leap-the-falls';
const LEAP_FEATS = [
    { slug: 'powerful-leap', rawId: 'HJYQlmGTdtyGWr6a' },
    { slug: 'quick-jump', rawId: 'ZBhvJ9O8MvBFAlhq' },
];

/**
 * Leap the Falls (immanenza): Powerful Leap e Quick Jump finche' la scintilla e' nell'ikon impresso (non espulsa).
 * Concessi con grantedBy e tolti quando l'immanenza non e' piu' attiva; non duplica talenti gia' presi.
 */
export function ensureExemplarLeapFeats(character: Character): Character {
    const feats = character.feats || [];
    // The grant arrives with the Leap the Falls feat entry: not before the level at which it was taken (builder invariant),
    // and the granted skill feats carry that level (never below the feat's own level 2).
    // (an entry in an inactive archetype slot, Free Archetype off, does not count: `feats` stays the full list for the grant sync)
    const leapEntry = getActiveFeats(character).find(f => f.featId === 'leap-the-falls' || f.featId === 'U13oe5dQFLvgNkUG');
    const grantLevel = Math.max(2, leapEntry?.level ?? 2);
    const want = isExemplarCharacter(character) && grantLevel <= (character.level || 1) && getActiveImbues(character).some(a => a.def.effect === 'skill-feats');
    // slug/_id, copia propria ridondante solo se a livello <= grantLevel (una copia piu' in alto non copre, resta in elenco),
    // realineamento del livello (talento sorgente spostato, vecchi salvataggi) e voci mancanti: ensureGrantedFeats
    const wanted = want ? LEAP_FEATS.map(d => ({ slug: d.slug, rawIds: [d.rawId], level: grantLevel, slotType: 'skill' as const })) : [];
    const next = ensureGrantedFeats(feats, EXEMPLAR_LEAP_GRANT, wanted, character);
    return next === feats ? character : { ...character, feats: next };
}

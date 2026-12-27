/**
 * Cosa il plasmaggio della barra (spellshapeBar.ts) fa ALL'INCANTESIMO che lancia (lotto 4 di sf2-spellshape): i tratti che aggiunge, l'area che cambia e, per Spiritual
 * Secret, il tipo di danno.
 *
 *  - 7 tratti: Burning Spell (fire), Dousing Spell (water), Growth Spell (wood), Rockslide Spell (earth), Wind-Tossed Spell (air), Reverberating Spell (sonic), Conceal Spell
 *    (subtle); Spiritual Secret dà sanctified e spirit. Nei dati (`ItemAlteration` `traits`) il predicato è solo `spellshape:<slug>`: il tratto si aggiunge a QUALUNQUE incantesimo
 *    lanciato col plasmaggio (la condizione del testo riguarda l'effetto principale, non il tratto).
 *  - Aree: Widen Spell e Spiritual Expansion Spell (`area-size` nei dati: esplosione di raggio ≥10 piedi +5; cono o linea ≤15 piedi +5, più lunghi +10; solo senza durata) e Growth
 *    Spell (esplosione +5, cono +10, linea +15, non un trucchetto: sta solo nel testo del talento). Le emanazioni e le altre aree non cambiano.
 *  - Spiritual Secret: `DamageAlteration` `damage-type` override `spirit`, per un trucchetto o un incantesimo da Strega che infligge danno.
 *
 * Valgono per l'incantesimo CON cui il magimorfico è stato lanciato (il chip dell'ultimo lancio, `Character.castSpellshape`, è legato al suo incantesimo da
 * `Character.castSpellshapeSpell`): tutte le righe di quell'incantesimo, fino al lancio successivo. Con `armed: true` (la finestra dei dadi, che si apre per lanciare) vale anche il
 * plasmaggio ancora armato. Le righe degli altri incantesimi non cambiano mai. Sul danno diretto, il persistente, lo schizzo e la cura non passano di qui (replaceDirectDamageType).
 */

import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getArmedBarSpellshape, getAvailableBarSpellshapes, getCastSpellshape, type SpellshapeOrigin } from './spellshapeBar';
import { getArmedDruidSpellshape } from './druidGaps';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { spellNameSlug } from './spellSlug';
import { replaceDirectDamageType } from './spellModifications';

export type SpellshapeAreaRule = 'widen' | 'growth';

export interface SpellshapeEffectDef {
    /** tratti che il plasmaggio aggiunge all'incantesimo (ItemAlteration `traits` dei dati) */
    traits?: string[];
    /** regola dell'area (Widen: dai dati `area-size`; Growth: dal testo) */
    area?: SpellshapeAreaRule;
    /** tipo che il plasmaggio dà al danno (DamageAlteration `damage-type` override dei dati) */
    damageType?: string;
    /** il tipo di danno vale solo per un incantesimo da Strega (testo: «a witch cantrip or witch spell that deals damage») */
    witchOnly?: boolean;
    /**
     * la condizione che i dati mettono ai tratti (lotto H3): `item:slug:heal` e `item:cast:actions` ≤ 2 (Purifying Spell), `item:duration:0`, `item:rank` ≤ 5 e non un trucchetto
     * (Mystery Conduit), `feat:widen-spell` o `feat:reach-spell` (Knowledge of Shapes). Senza `when` i tratti valgono per qualunque incantesimo lanciato col plasmaggio.
     */
    when?: (ctx: SpellshapeContext) => boolean;
    /** Punti Focalizzazione che il Lancia spende (Consecrate Spell: `ItemAlteration` `focus-point-cost` dei dati; lo spende spellshapeBar.ts) */
    focusCost?: number;
}

export interface SpellshapeContext {
    character: Character;
    spell: { name: string; rank?: number; traits?: string[]; duration?: string | null; sustained?: boolean };
    /** le azioni scelte nella riga (Heal a 1, 2, 3 azioni) */
    actions?: number;
    /** il rango a cui si lancia (innalzato dallo slot), altrimenti il rango dell'incantesimo */
    castRank?: number;
}

const isCantripSpell = (spell: SpellshapeContext['spell']): boolean => (spell.rank ?? 1) === 0 || (spell.traits ?? []).map(t => t.toLowerCase()).includes('cantrip');
/** `item:duration:0`: nessuna durata (un incantesimo sostenuto ha una durata anche senza tempo scritto) */
const hasNoDuration = (spell: SpellshapeContext['spell']): boolean => !spell.sustained && !(spell.duration ?? '').trim();

export const SPELLSHAPE_EFFECTS: Readonly<Record<string, SpellshapeEffectDef>> = {
    'burning-spell': { traits: ['fire'] },
    'dousing-spell': { traits: ['water'] },
    'growth-spell': { traits: ['wood'], area: 'growth' },
    'rockslide-spell': { traits: ['earth'] },
    'wind-tossed-spell': { traits: ['air'] },
    'reverberating-spell': { traits: ['sonic'] },
    'conceal-spell': { traits: ['subtle'] },
    // Lotto H3 (L13): Melodious Spell (the limit of its text — with Create a Diversion, Demoralize, Perform or Request the spell needs an auditory, emotion, sonic or visual
    // trait — is in the description the bar shows), Knowledge of Shapes and Mystery Conduit (cursebound: the Oracle raises the value by hand in the Oracle modal), Purifying Spell
    'melodious-spell': { traits: ['subtle'] },
    'knowledge-of-shapes': { traits: ['cursebound'], when: ({ character }) => characterHasEffectiveFeatId(character, 'widen-spell', 'reach-spell') },
    'mystery-conduit': { traits: ['cursebound'], when: ({ spell, castRank }) => hasNoDuration(spell) && (castRank ?? spell.rank ?? 1) <= 5 && !isCantripSpell(spell) },
    'purifying-spell': { traits: ['water'], when: ({ spell, actions }) => spell.name === 'Heal' && (actions ?? 1) <= 2 },
    // Consecrate Spell: 1 Focus Point at the Cast, and the extra damage as a tick (spellFlatDamage.ts; the type is chosen on the bar)
    'consecrate-spell': { focusCost: 1 },
    'widen-spell': { area: 'widen' },
    'spiritual-expansion-spell': { area: 'widen' },
    'spiritual-secret': { traits: ['sanctified', 'spirit'], damageType: 'spirit', witchOnly: true },
};

/**
 * Lotto F2. Does the table above already apply this `ItemAlteration` of a spellshape (the K16 detector asks it; the reader is `spellshapeAddedTraits` / `spellshapeArea`)?
 * The rule names its spellshape in its predicate (`spellshape:<slug>`): a `traits` add of a trait the table gives, or an `area-size` add of Widen Spell /
 * Spiritual Expansion Spell (+5 or +10 feet, `applyAreaRule('widen')`).
 */
export function spellshapeRuleRead(rule: Record<string, unknown>): boolean {
    if (rule.key !== 'ItemAlteration' || rule.itemType !== 'spell' || rule.mode !== 'add') return false;
    const atoms = JSON.stringify(rule.predicate ?? '').match(/spellshape:[a-z-]+/g) ?? [];
    return atoms.some(atom => {
        const def = SPELLSHAPE_EFFECTS[atom.slice('spellshape:'.length)];
        if (!def) return false;
        // the value is one trait or a list of them (Melodious Spell: `["subtle"]`)
        if (rule.property === 'traits') {
            const values = Array.isArray(rule.value) ? rule.value : [rule.value];
            return values.length > 0 && values.every(v => typeof v === 'string' && !!def.traits?.includes(v));
        }
        if (rule.property === 'focus-point-cost') return typeof rule.value === 'number' && rule.value === def.focusCost;
        return rule.property === 'area-size' && def.area === 'widen' && (rule.value === 5 || rule.value === 10);
    });
}

interface SpellRef { name: string }
export interface SpellshapeOptions {
    /**
     * conta anche il plasmaggio ARMATO (la finestra dei dadi); senza, solo quello già lanciato su questo incantesimo. Con `armed`, se c'è QUALUNQUE plasmaggio armato (della barra anche
     * fuori tabella, del Mago o del Druido) il chip dell'ultimo lancio NON vale più: si sta lanciando un'altra cosa. Con niente di armato vale il chip dell'incantesimo.
     */
    armed?: boolean;
    /** da quale riga viene l'incantesimo (il chip è legato a nome + origine): classe (default), innato, oggetto; `any` = non si sa (il dettaglio): vale il nome */
    origin?: SpellshapeOrigin | 'any';
    /** l'incantesimo è della CLASSE (slot, repertorio, trucchetto), non innato né da oggetto: serve alle condizioni «da Strega» di Spiritual Secret */
    classSpell?: boolean;
    /** le azioni scelte nella riga (Heal a 1, 2, 3 azioni: Purifying Spell vale fino a 2) */
    actions?: number;
    /** il rango a cui si lancia (Mystery Conduit: fino al 5°) */
    castRank?: number;
}

/** `bound` è la chiave del chip (spellshapeBindingKey: nome@origine); un valore senza origine vale per ogni origine */
function bindingMatches(bound: string | undefined, spellName: string, origin: SpellshapeOrigin | 'any'): boolean {
    if (!bound) return false;
    const [name, from] = bound.split('@');
    return name === spellNameSlug(spellName) && (origin === 'any' || !from || from === origin);
}

/**
 * Il plasmaggio che vale per quell'incantesimo: l'armato (solo con `armed`; se ce n'è uno qualunque armato, vale solo se è uno della tabella) oppure quello dell'ultimo lancio, se
 * fu fatto su QUESTO incantesimo e da QUESTA origine (classe, innato, oggetto).
 */
export function getActiveSpellshape(character: Character, spell: SpellRef, opts: SpellshapeOptions = {}): string | undefined {
    if (opts.armed && (character.armedSpellshape || character.wizardArmedSpellshape || character.druidArmedSpellshape)) {
        // the generic bar's, or the Druid's (Purifying Spell is on the Druid bar): only the ones with a line in the table count
        const armed = getArmedBarSpellshape(character) ?? getArmedDruidSpellshape(character);
        return armed && SPELLSHAPE_EFFECTS[armed.id] ? armed.id : undefined;
    }
    const cast = character.castSpellshape;
    if (cast && SPELLSHAPE_EFFECTS[cast] && bindingMatches(character.castSpellshapeSpell, spell.name, opts.origin ?? 'class')) return cast;
    return undefined;
}

/**
 * I tratti che il plasmaggio aggiunge e l'incantesimo non ha già. Spiritual Secret segue la STESSA condizione del tipo di danno (testo: «a witch cantrip or witch spell that deals
 * damage»): una Strega, un incantesimo della classe (`classSpell`) con danno. Gli altri tratti seguono i dati (qualunque incantesimo lanciato col plasmaggio).
 */
export function spellshapeAddedTraits(character: Character, spell: SpellRef & { traits?: string[]; damage?: string | null; rank?: number; duration?: string | null; sustained?: boolean }, opts: SpellshapeOptions = {}): string[] {
    const slug = getActiveSpellshape(character, spell, opts);
    const def = slug ? SPELLSHAPE_EFFECTS[slug] : undefined;
    if (def?.witchOnly && (!opts.classSpell || !spell.damage || character.classId !== getClassIdByName('Witch'))) return [];
    // The condition the data puts on the trait (lotto H3): the spell, the actions of the row, the rank it is cast at
    if (def?.when && !def.when({ character, spell, actions: opts.actions, castRank: opts.castRank })) return [];
    const have = new Set((spell.traits ?? []).map(t => t.toLowerCase()));
    return (def?.traits ?? []).filter(t => !have.has(t));
}

/** The name of the spellshape that counts for a spell, wherever it is armed or cast from (the generic bar, the Druid's bar, the chip of the last Cast) */
export function getSpellshapeDisplay(character: Character, slug: string): { name: string; nameIt: string } | undefined {
    const bar = getAvailableBarSpellshapes(character).find(s => s.id === slug) ?? (getCastSpellshape(character)?.id === slug ? getCastSpellshape(character) : undefined);
    const druid = getArmedDruidSpellshape(character);
    return bar ?? (druid && druid.id === slug ? druid : undefined);
}

const AREA_RE = /^(\d+)-foot\s+(burst|cone|line)$/i;

/**
 * La regola d'area applicata a una stringa d'area ("20-foot burst"). Widen: senza durata; esplosione di raggio ≥10 +5, cono/linea ≤15 +5, più lunghi +10. Growth: non un
 * trucchetto; esplosione +5, cono +10, linea +15. Un'altra area (emanazione, quadrato, «varies»), nessuna area o una regola che non si applica restituiscono l'area com'è.
 */
export function applyAreaRule<T extends string | null | undefined>(rule: SpellshapeAreaRule, area: T, duration: string | null | undefined, nonCantrip: boolean): T {
    const m = area ? AREA_RE.exec((area as string).trim()) : null;
    if (!m) return area;
    const size = Number(m[1]);
    const type = m[2].toLowerCase();
    let add = 0;
    if (rule === 'widen') {
        if (duration && duration.trim()) return area;
        if (type === 'burst') add = size >= 10 ? 5 : 0;
        else add = size <= 15 ? 5 : 10;
    } else {
        if (!nonCantrip) return area;
        add = type === 'burst' ? 5 : type === 'cone' ? 10 : 15;
    }
    return add ? (`${size + add}-foot ${type}` as T) : area;
}

/** L'area dell'incantesimo con il plasmaggio (Widen, Spiritual Expansion, Growth); `spell.area` è l'area della riga (già innalzata) */
export function spellshapeArea(
    character: Character,
    spell: SpellRef & { area?: string | null; duration?: string | null; sustained?: boolean; rank?: number; traits?: string[] },
    opts: SpellshapeOptions = {},
): string | null | undefined {
    const slug = getActiveSpellshape(character, spell, opts);
    const rule = slug ? SPELLSHAPE_EFFECTS[slug].area : undefined;
    if (!rule) return spell.area;
    const nonCantrip = !((spell.rank ?? 1) === 0 || (spell.traits ?? []).includes('cantrip'));
    // A sustained spell has a duration even with no time written (Quench, Breath of Drought): Widen Spell / Spiritual Expansion Spell do not widen it
    return applyAreaRule(rule, spell.area, spell.sustained ? 'sustained' : spell.duration, nonCantrip);
}

/**
 * Il NUMERO che il plasmaggio aggiunge solo nel testo del talento (D8: non è un tiro dell'app, il giocatore lo vede scritto): Burning Spell, danno persistente da fuoco pari al
 * rango dell'incantesimo («the spell deals additional persistent fire damage equal to the spell rank»: non un trucchetto, danno a un solo bersaglio, nessun effetto se l'incantesimo
 * ha già un persistente da fuoco); Reverberating Spell, 1d8 sonico in più (non un trucchetto, danno in un'area). `castRank` è il rango del lancio. Formula in inglese ("4 persistent fire",
 * "1d8 sonic"): chi la mostra la traduce con `localizeSpellDamage`. `undefined` quando il plasmaggio non c'è o l'incantesimo non rientra.
 */
export function spellshapeExtraNote(
    character: Character,
    spell: SpellRef & { damage?: string | null; area?: string | null; rank?: number; traits?: string[] },
    castRank: number,
    opts: SpellshapeOptions = {},
): string | undefined {
    const slug = getActiveSpellshape(character, spell, opts);
    if (slug !== 'burning-spell' && slug !== 'reverberating-spell') return undefined;
    const isCantrip = (spell.rank ?? 1) === 0 || (spell.traits ?? []).includes('cantrip');
    if (isCantrip || !spell.damage) return undefined;
    if (slug === 'burning-spell') {
        if (spell.area || /persistent\s+fire/i.test(spell.damage) || castRank < 1) return undefined;
        return `${castRank} persistent fire`;
    }
    return spell.area ? '1d8 sonic' : undefined;
}

/**
 * Spiritual Secret: il danno diretto dell'incantesimo diventa `spirit`. `classSpell`: la riga è un incantesimo della classe (slot, repertorio, trucchetto), non un incantesimo
 * innato o da oggetto; solo una Strega. Il persistente, lo schizzo e la cura restano; senza danno non fa nulla.
 */
export function applySpellshapeDamageType<T extends string | null | undefined>(
    character: Character, spell: SpellRef, damage: T, opts: SpellshapeOptions & { classSpell: boolean },
): T {
    if (!damage) return damage;
    const slug = getActiveSpellshape(character, spell, opts);
    const def = slug ? SPELLSHAPE_EFFECTS[slug] : undefined;
    if (!def?.damageType) return damage;
    if (def.witchOnly && (!opts.classSpell || character.classId !== getClassIdByName('Witch'))) return damage;
    return replaceDirectDamageType(damage, def.damageType);
}

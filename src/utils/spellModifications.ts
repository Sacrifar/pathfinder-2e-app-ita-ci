/**
 * Modifiche di un incantesimo dell'archetipo Spell Trickster (lotto 2 di sf2-spellshape).
 *
 * Dedica Spell Trickster: «Each time you Cast the Spell corresponding to the feat you chose, you decide whether to cast its normal or modified version. You can
 * only apply one modification to a spell at a time, even if you know more than one modification for that spell. Besides modifications mentioned in the feat, the
 * spell functions as normal.» Ogni talento dell'archetipo modifica UN incantesimo (nei dati: una ItemAlteration col predicato `item:slug:<incantesimo>`); per ogni
 * incantesimo si sceglie «Normale» oppure UNA delle modifiche che il personaggio ha. La scelta è del personaggio, per incantesimo (non per riga), persistente e mai
 * consumata dal Lancia (`Character.spellModification`: slug del nome dell'incantesimo -> slug del talento).
 *
 * I dati danno quasi solo un testo (la `description` della ItemAlteration è una chiave di lingua di Foundry che qui non c'è): il testo mostrato è la descrizione del
 * talento. I NUMERI (lotto 3a) sono applicati: i dadi di Choking Smoke e Lingering Flames (numero di dadi dalla `DamageAlteration` `dice-number` dei dati, con
 * `@spell.rank` valutato sul rango del lancio; il persistente di Lingering Flames scritto a mano: sta solo nel testo), il tiro per colpire che Forceful Push e
 * Animate Net aggiungono (Toppling Tentacles solo su Slither, dato che Black Tentacles ha già il tratto `attack`) e il rango minimo al lancio. Il danno passa da un solo punto,
 * `resolveSpellDamage` (spellRollModifiers.ts): riga, finestra dei dadi e dettaglio.
 *
 * Le 4 voci Magia del Sangue dello Stregone NON stanno qui: non sono varianti di un incantesimo (sono effetti di Magia del Sangue dati da un talento).
 */

import type { Character } from '../types/character';
import { getFeats, type LoadedFeat } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import { getSpellBySlug, spellNameSlug } from './spellSlug';
import { evaluateFormula } from './formulaEvaluator';
import { getChampionSanctificationTrait } from './sanctificationTrait';

export interface SpellModificationDef {
    /** slug del talento (`LoadedFeat.id`) */
    feat: string;
    /** slug dell'incantesimo modificato (slug del nome, come `item:slug` di Foundry) */
    spell: string;
    /**
     * Rango minimo di lancio della modifica, dal predicato `gte` su `item:level` / `item:rank` dei dati: Choking Smoke 6 («heightened to at least 6th»), Smoldering
     * Explosion 4 («at least 4th rank»), Beacon Mark 4 e Drenching Mist 3 (decisione del coordinatore: tutta la loro modifica è la voce «Heightened (4th / 3rd)»
     * che aggiungono, quindi sotto quel rango non fa niente). Disk Rider NON lo ha (`item:rank` ≥ 3 sta nella sola voce aggiunta, ma la modifica ha anche la durata
     * sostenuta, che vale a ogni rango). Un test lega i valori ai dati.
     */
    minRank?: number;
    /**
     * La modifica AGGIUNGE un tiro per colpire d'incantesimo che l'incantesimo normale non ha (Forceful Push su Telekinetic Hand, Animate Net su Animate Rope: «Make a
     * spell attack roll against the target's Fortitude / Reflex DC»). Un test lo lega ai dati.
     */
    addsAttackRoll?: true;
    /** la modifica c'è solo con un tratto sacro/empio (predicato `self:trait:holy|unholy` dei dati): Divine Castigation. Il tratto è quello del personaggio. */
    requiresSanctification?: boolean;
}

/**
 * Lo slug di alcuni predicati dei dati è pre-remaster: Disk Rider nomina `floating-disk`, ma il testo del talento rimanda all'incantesimo Carryall («Floating Disk»
 * prima del Remaster) e nei dati non esiste nessun incantesimo con quello slug. L'alias vive qui, non nei JSON (`src/data/pf2e` non si tocca).
 */
export const SPELL_SLUG_ALIASES: Readonly<Record<string, string>> = {
    'floating-disk': 'carryall',
    'black-tentacles': 'slither', // https://2e.aonprd.com/Spells.aspx?ID=23 → ID=1676
};

/** I 24 talenti Spell Trickster legati a un incantesimo, più Agile Hand (la sua spunta di Furto resta com'è: situationalEffects.ts). Un test li lega ai dati in entrambe le direzioni. */
export const SPELL_MODIFICATIONS: readonly SpellModificationDef[] = [
    { feat: 'agile-hand', spell: 'telekinetic-hand' },
    { feat: 'forceful-push', spell: 'telekinetic-hand', addsAttackRoll: true },
    { feat: 'larcenous-hand', spell: 'telekinetic-hand' },
    { feat: 'animate-net', spell: 'animate-rope', addsAttackRoll: true },
    { feat: 'barrier-shield', spell: 'shield' },
    { feat: 'beacon-mark', spell: 'sigil', minRank: 4 },
    { feat: 'tracing-sigil', spell: 'sigil' },
    { feat: 'choking-smoke', spell: 'fireball', minRank: 6 },
    { feat: 'lingering-flames', spell: 'fireball' },
    { feat: 'scattered-fire', spell: 'fireball' },
    { feat: 'smoldering-explosion', spell: 'fireball', minRank: 4 },
    { feat: 'confounding-image', spell: 'mirror-image' },
    { feat: 'directed-poison', spell: 'toxic-cloud' },
    { feat: 'disk-rider', spell: 'carryall' },
    { feat: 'drenching-mist', spell: 'mist', minRank: 3 },
    { feat: 'obscured-terrain', spell: 'mist' },
    { feat: 'shining-arms', spell: 'light' },
    { feat: 'wild-lights', spell: 'light' },
    { feat: 'siphoning-touch', spell: 'vampiric-feast' },
    { feat: 'steal-vitality', spell: 'vampiric-feast' },
    { feat: 'summon-ensemble', spell: 'summon-instrument' },
    { feat: 'surrounding-flames', spell: 'wall-of-fire' },
    { feat: 'toppling-tentacles', spell: 'slither', addsAttackRoll: true },
    { feat: 'uneasy-rest', spell: 'sleep' },
    { feat: 'volatile-grease', spell: 'grease' },
];

/**
 * Divine Castigation (Chierico, livello 1): stessa scelta per incantesimo, su Harm e su Heal (due slug `item:slug` nel predicato dei dati), solo con un tratto
 * sacro o empio. Tabella a parte: SPELL_MODIFICATIONS è legata ai dati dei soli talenti Spell Trickster (un test la tiene a 25 voci).
 */
export const SANCTIFICATION_SPELL_MODIFICATIONS: readonly SpellModificationDef[] = [
    { feat: 'divine-castigation', spell: 'harm', requiresSanctification: true },
    { feat: 'divine-castigation', spell: 'heal', requiresSanctification: true },
];

export interface SpellModification {
    /** slug del talento */
    feat: string;
    /** slug dell'incantesimo */
    spell: string;
    name: string;
    nameIt: string;
    /** descrizione del talento (testo semplice), nelle due lingue */
    description: string;
    descriptionIt: string;
    /** la modifica cambia i DADI del danno (DamageAlteration `dice-number` nei dati): il numero lo calcola `getModificationDiceCount` (lotto 3a) */
    changesDice: boolean;
    /** la formula Foundry del numero di dadi (`2*(@spell.rank - 3)`, `2 + @spell.rank`), se la modifica cambia i dadi */
    diceNumberFormula?: string;
    /** rango minimo di lancio, se la modifica lo ha (vedi `SpellModificationDef.minRank`) */
    minRank?: number;
    /** la modifica aggiunge un tiro per colpire d'incantesimo (vedi `SpellModificationDef.addsAttackRoll`) */
    addsAttackRoll?: boolean;
    /** tratto che la modifica aggiunge all'incantesimo: il tratto sacro/empio del personaggio (Divine Castigation) */
    addsTrait?: 'holy' | 'unholy';
    /** tipo che la modifica dà al danno dell'incantesimo (DamageAlteration `damage-type` dei dati: Divine Castigation, spirituale); il ramo cura non cambia */
    damageType?: string;
}

/** La chiave di un incantesimo (o di uno slug già scritto): lo slug del nome, uguale per ogni riga dello stesso incantesimo e per le sue copie innalzate */
export function spellModificationKey(spell: string | { name: string }): string {
    return typeof spell === 'string' ? spell : spellNameSlug(spell.name);
}

let featBySlug: Map<string, LoadedFeat> | undefined;
function modificationFeats(): Map<string, LoadedFeat> {
    if (!featBySlug) {
        const wanted = new Set([...SPELL_MODIFICATIONS, ...SANCTIFICATION_SPELL_MODIFICATIONS].map(m => m.feat));
        featBySlug = new Map(getFeats().filter(f => wanted.has(f.id)).map(f => [f.id, f]));
    }
    return featBySlug;
}

const diceRuleOf = (f: LoadedFeat): { key?: string; property?: string; value?: unknown } | undefined =>
    ((f.rules ?? []) as Array<{ key?: string; property?: string; value?: unknown }>).find(r => r?.key === 'DamageAlteration' && r.property === 'dice-number');
const changesDiceOf = (f: LoadedFeat): boolean => !!diceRuleOf(f);

/** Il tipo di danno che il talento impone (DamageAlteration `damage-type`, modo `override`), se lo impone */
const damageTypeOf = (f: LoadedFeat): string | undefined => {
    const rule = ((f.rules ?? []) as Array<{ key?: string; property?: string; mode?: string; value?: unknown }>)
        .find(r => r?.key === 'DamageAlteration' && r.property === 'damage-type' && r.mode === 'override');
    return typeof rule?.value === 'string' ? rule.value : undefined;
};

function toModification(def: SpellModificationDef, f: LoadedFeat, trait: 'holy' | 'unholy' | null): SpellModification {
    const diceValue = diceRuleOf(f)?.value;
    const damageType = def.requiresSanctification ? damageTypeOf(f) : undefined;
    return {
        feat: def.feat, spell: def.spell, name: f.name, nameIt: f.nameIt || f.name,
        description: f.description, descriptionIt: f.descriptionIt || f.description, changesDice: changesDiceOf(f),
        ...(typeof diceValue === 'string' || typeof diceValue === 'number' ? { diceNumberFormula: String(diceValue) } : {}),
        ...(def.minRank ? { minRank: def.minRank } : {}),
        ...(def.addsAttackRoll ? { addsAttackRoll: true } : {}),
        ...(def.requiresSanctification && trait ? { addsTrait: trait } : {}),
        ...(damageType ? { damageType } : {}),
    };
}

/**
 * Le modifiche che il personaggio ha per quell'incantesimo: i suoi talenti ATTIVI (Free Archetype, concessi dalla Dedica) presi a un livello fino al suo
 * (invariante del builder: un talento sopra il livello resta nell'elenco ma non conta), riconosciuti per `_id` o per slug. In ordine alfabetico del nome.
 */
export function getSpellModificationsFor(character: Character, spell: string | { name: string }): SpellModification[] {
    const key = spellModificationKey(spell);
    const target = SPELL_SLUG_ALIASES[key] ?? key;
    const defs = [...SPELL_MODIFICATIONS, ...SANCTIFICATION_SPELL_MODIFICATIONS].filter(m => m.spell === target);
    if (defs.length === 0) return [];
    const owned = new Set(getEffectiveFeats(character).map(f => f.featId));
    // il tratto sacro/empio del personaggio (Chierico o Campione: divinità + scelta): serve solo alle modifiche che lo richiedono
    const trait = defs.some(d => d.requiresSanctification) ? getChampionSanctificationTrait(character) : null;
    const out: SpellModification[] = [];
    for (const def of defs) {
        if (def.requiresSanctification && !trait) continue;
        const f = modificationFeats().get(def.feat);
        if (f && (owned.has(f.id) || (!!f.rawId && owned.has(f.rawId)))) {
            // La versione Legacy ha già il tiro e conserva la propria chiave salvata.
            const effective = key === target ? def : {
                ...def, spell: key, addsAttackRoll: getSpellBySlug(key)?.traits.includes('attack') ? undefined : def.addsAttackRoll,
            };
            out.push(toModification(effective, f, trait));
        }
    }
    return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** La modifica SCELTA per quell'incantesimo, se il personaggio ha ancora il talento (una scelta stantia si legge «Normale» ma resta salvata), a qualunque rango */
export function getChosenSpellModification(character: Character, spell: string | { name: string }): SpellModification | undefined {
    const feat = character.spellModification?.[spellModificationKey(spell)];
    return feat ? getSpellModificationsFor(character, spell).find(m => m.feat === feat) : undefined;
}

/** La modifica scelta vale al rango di lancio dato? Senza rango (riga senza lancio) o senza rango minimo sì; sotto il minimo no. */
export function spellModificationAppliesAtRank(mod: Pick<SpellModification, 'minRank'>, castRank?: number): boolean {
    return !mod.minRank || castRank === undefined || castRank >= mod.minRank;
}

/**
 * La modifica che vale ORA per quell'incantesimo. Con il rango di lancio (`castRank`: rango dello slot, dell'innalzamento o dell'oggetto) una modifica con
 * rango minimo sotto il minimo non si applica: vale «Normale», ma la scelta resta salvata (`getChosenSpellModification` la vede ancora) e torna salendo di rango.
 * Senza `castRank` (nessun lancio in vista) il filtro non c'è.
 */
export function getActiveSpellModification(character: Character, spell: string | { name: string }, castRank?: number): SpellModification | undefined {
    const chosen = getChosenSpellModification(character, spell);
    return chosen && spellModificationAppliesAtRank(chosen, castRank) ? chosen : undefined;
}

/**
 * Il tipo di danno della modifica attiva (Divine Castigation: spirito) al posto del tipo del ramo DANNO dell'incantesimo ("1d8 void" -> "1d8 spirit", "1d8+2
 * vitality" -> "1d8+2 spirit"), come fa il predicato `damage-type` -> `override` dei dati. Solo il primo danno diretto (né persistente, né da schizzo, né cura);
 * una formula senza modifica attiva, senza danno diretto o con più testo dopo il tipo resta com'è. Il ramo CURA non passa di qui: lo calcola
 * `resolveSpellDamage` dalla formula originale.
 */
export function applySpellModificationDamageType<T extends string | null | undefined>(
    character: Character,
    spell: { name?: string },
    damage: T,
    castRank?: number,
): T {
    if (!damage || !spell.name) return damage;
    const type = getActiveSpellModification(character, { name: spell.name }, castRank)?.damageType;
    return type ? replaceDirectDamageType(damage, type) : damage;
}

/**
 * Cambia il TIPO del primo danno diretto della formula ("1d8 void" -> "1d8 spirit"): né persistente, né da schizzo, né cura; senza danno diretto o con altro testo
 * dopo il tipo resta com'è. Condiviso da Divine Castigation (modifica) e da Spiritual Secret (plasmaggio, spellshapeEffects.ts).
 */
export function replaceDirectDamageType<T extends string | null | undefined>(damage: T, type: string): T {
    if (!damage) return damage;
    const parts = (damage as string).split(/\s+\+\s+/);
    const at = parts.findIndex(p => /^(?:\d+d\d+(?:\s*[+-]\s*\d+)?|\d+)(?=\s|$)/.test(p.trim()) && !/\b(?:persistent|splash|healing)\b/i.test(p));
    if (at === -1) return damage;
    const m = parts[at].trim().match(/^(\d+d\d+(?:\s*[+-]\s*\d+)?|\d+)(?:\s+([a-z]+))?$/i);
    if (!m) return damage;
    parts[at] = `${m[1]} ${type}`;
    return parts.join(' + ') as T;
}

/**
 * Sceglie la modifica di un incantesimo (`undefined` = «Normale»: toglie la chiave, e un record vuoto toglie il campo). Una sola per incantesimo: sceglierne un'altra
 * sostituisce la prima. Una modifica che il personaggio non ha (o di un altro incantesimo) non cambia nulla (stesso oggetto).
 */
export function setSpellModification(character: Character, spell: string | { name: string }, feat: string | undefined): Character {
    const key = spellModificationKey(spell);
    if (!feat) {
        const current = character.spellModification;
        if (!current || !(key in current)) return character;
        const { [key]: _gone, ...rest } = current;
        if (Object.keys(rest).length === 0) {
            const { spellModification: _all, ...others } = character;
            return others as Character;
        }
        return { ...character, spellModification: rest };
    }
    if (!getSpellModificationsFor(character, spell).some(m => m.feat === feat)) return character;
    if (character.spellModification?.[key] === feat) return character;
    return { ...character, spellModification: { ...(character.spellModification ?? {}), [key]: feat } };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------------
// I NUMERI (lotto 3a)
// ---------------------------------------------------------------------------------------------------------------------------------------------------------

/**
 * Quanti dadi ha il danno di quell'incantesimo con la modifica, al rango del lancio: la formula Foundry `dice-number` dei dati (`2*(@spell.rank - 3)` per
 * Choking Smoke, `2 + @spell.rank` per Lingering Flames) valutata con `@spell.rank` = rango del lancio. `undefined` se la modifica non cambia i dadi o se la formula
 * non dà un intero positivo (mai «0d6»: il danno normale resta).
 */
export function getModificationDiceCount(mod: Pick<SpellModification, 'diceNumberFormula'>, castRank: number): number | undefined {
    if (!mod.diceNumberFormula) return undefined;
    const n = evaluateFormula(mod.diceNumberFormula, { spell: { rank: castRank } });
    return typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : undefined;
}

/**
 * Il danno PERSISTENTE che una modifica aggiunge e che i dati non danno come regola (sta solo nel testo del talento): Lingering Flames, «deal 2 persistent fire
 * damage to creatures that fail their save, doubled as normal on a critical failure», «Heightened (+1) … the persistent fire damage is increased by 2»: a rango r
 * sono 2 + 2×(r − 3) = 2r − 4. Va solo a chi fallisce il tiro salvezza (promemoria nel testo del talento sotto il selettore); il tiro lo include come ogni altro
 * danno persistente di un incantesimo («… persistent fire»).
 */
const EXTRA_PERSISTENT_DAMAGE: Readonly<Record<string, (castRank: number) => string | undefined>> = {
    'lingering-flames': r => (r >= 3 ? `${2 * r - 4} persistent fire` : undefined),
};

/**
 * Applica la modifica al danno dell'incantesimo: sostituisce il NUMERO di dadi del primo danno diretto (il tipo e gli altri termini restano) e aggiunge il
 * persistente scritto a mano. Toppling Tentacles su Slither sostituisce invece l'intera formula del colpo.
 */
export function applySpellModificationToDamage<T extends string | null | undefined>(damage: T, mod: SpellModification | undefined, castRank: number): T {
    // «Replace the spell's standard effects»: anche il veleno intensificato sparisce. Black Tentacles ha già il danno giusto.
    if (damage && mod?.feat === 'toppling-tentacles' && mod.spell === 'slither') return '3d6 bludgeoning' as T;
    if (!damage || !mod?.changesDice) return damage;
    const dice = getModificationDiceCount(mod, castRank);
    if (dice === undefined) return damage;
    const parts = (damage as string).split(/\s+\+\s+/);
    const at = parts.findIndex(p => /^\d+d\d+/.test(p.trim()) && !/\b(?:persistent|splash|healing)\b/i.test(p));
    if (at === -1) return damage;
    parts[at] = parts[at].trim().replace(/^\d+d/, `${dice}d`);
    const extra = EXTRA_PERSISTENT_DAMAGE[mod.feat]?.(castRank);
    if (extra) parts.push(extra);
    return parts.join(' + ') as T;
}

/** Il danno di un incantesimo con la modifica ATTIVA al rango del lancio (la scelta del personaggio, filtrata dal rango minimo). Un solo punto: `resolveSpellDamage`. */
export function applyActiveSpellModificationToDamage<T extends string | null | undefined>(
    character: Character, spell: { name?: string }, damage: T, castRank: number,
): T {
    if (!damage || !spell.name) return damage;
    return applySpellModificationToDamage(damage, getActiveSpellModification(character, { name: spell.name }, castRank), castRank);
}

/**
 * L'incantesimo ha un tiro per colpire d'incantesimo: il tratto `attack` oppure una modifica attiva che lo aggiunge, al rango del
 * lancio. Gli altri lettori del tratto (Bloodrager, Spellstrike del Magus, Eldritch Shot) leggono ancora solo il tratto: non vedono l'attacco aggiunto.
 */
export function spellHasAttackRoll(character: Character, spell: { name: string; traits?: string[] }, castRank?: number): boolean {
    return !!spell.traits?.includes('attack') || !!getActiveSpellModification(character, spell, castRank)?.addsAttackRoll;
}

/**
 * Il tiro salvezza che l'incantesimo chiede al bersaglio, al rango del lancio. Una modifica che aggiunge il tiro per colpire «replaces the spell's standard
 * effects»: si tira contro la CD del bersaglio, che non tira più (Toppling Tentacles su Slither, «spell attack rolls against the Reflex DCs»).
 */
export function getSpellSave(character: Character, spell: { name: string; save?: string | null }, castRank?: number): string | undefined {
    return getActiveSpellModification(character, spell, castRank)?.addsAttackRoll ? undefined : spell.save || undefined;
}

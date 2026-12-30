/**
 * Exemplar: stato della Scintilla Divina e talenti impressi negli ikon (imbue).
 *
 * Modelli:
 * - character.exemplarIkons.activeIkon = ikon che contiene la scintilla; sparkCastOut = la scintilla e' stata
 *   espulsa dalla Trascendenza (nessuna immanenza finche' non la rimetti con Shift Immanence).
 * - character.exemplarIkons.imbues[slugTalento] = ikon in cui il talento e' impresso (solo tipi ammessi dall'"Usage").
 * - character.exemplarIkons.weaponItems[ikonId] = `instanceId` della voce dello zaino legata all'ikon d'arma (le schede salvate con l'identificativo di
 *   catalogo le migra migrateCharacter). Il legame vale solo per una voce che l'«Usage» dell'ikon ammette (isIkonWeapon).
 * L'immanenza di un talento vale solo se il suo ikon impresso contiene la scintilla.
 */
import type { Character, EquippedItem } from '../types/character';
import { getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { ownedWeaponEntries } from './designatedItems';
import { FIST_WEAPON_ID, getFistWeapon, HANDWRAPS_ID } from './fistStrike';
import { getIkonById, getUsableIkonIds, type IkonType } from './exemplarIkons';
import { getSpiritStrikingBonus, isExemplarCharacter } from './exemplarStrikes';
import { EPITHET_SPARK_GRANT, getEpithetEnergizedTrait } from './exemplarEpithets';
import type { WeaponLike } from './weaponFamiliarity';
import { getEffectiveFeats } from './featSlotUsage';
import { fixedReachFt } from './weaponIsRanged';

export interface ImbueFeatDef {
    slug: string;
    rawId: string;
    level: number;
    /** Tipi di ikon ammessi (da "Usage imbued into ...") */
    types: IkonType[];
    requiredIkon?: string;
    /** Effetto meccanico dell'immanenza che l'app sa applicare */
    effect?: 'thrown-trait' | 'reach-trait' | 'skill-feats' | 'enlarge';
}

export const IMBUE_FEATS: ImbueFeatDef[] = [
    { slug: 'twin-stars', rawId: 'pJaJUmTrQkXW2s9G', level: 1, types: ['weapon'] },
    { slug: 'hurl-at-the-horizon', rawId: 'VTmRh5FJTxo4btKO', level: 2, types: ['weapon'], effect: 'thrown-trait' },
    { slug: 'leap-the-falls', rawId: 'U13oe5dQFLvgNkUG', level: 2, types: ['body'], effect: 'skill-feats' },
    { slug: 'red-gold-mortality', rawId: 'zpeIbe0nQG52YU7a', level: 2, types: ['weapon'] },
    { slug: 'follow-the-threads-of-fate', rawId: 'KlqL2QCGvcf6vbta', level: 4, types: ['worn', 'weapon'] },
    { slug: 'steel-on-steel', rawId: '0WKTvyN5nkNRed6e', level: 4, types: ['weapon', 'worn'] },
    { slug: 'through-the-needle\'s-eye', rawId: 'qrATFcnSEmEcD6bJ', level: 4, types: ['weapon'] },
    { slug: 'binding-serpents-celestial-arrow', rawId: 'lJ9j4mtNEjXoKvei', level: 6, types: ['weapon'] },
    { slug: 'motionless-cutter', rawId: 'W2nSF326oSkAaDjw', level: 6, types: ['weapon'] },
    { slug: 'riddle-the-sphinx', rawId: 'iyZC5hdOpfQhQQhn', level: 6, types: ['body'] },
    { slug: 'shield-of-stone', rawId: '6piAFd27zoIXvM9Q', level: 6, types: ['worn'], requiredIkon: 'lJAQPRT2t8IABR4v' },
    { slug: 'breath-of-vital-ash', rawId: '5p6WWNOSZ7spNCNP', level: 10, types: ['body'] },
    { slug: 'journey-of-the-sky-chariot', rawId: 'zxP9xHpChl9y8wNW', level: 10, types: ['body', 'worn'] },
    { slug: 'mated-birds-in-paired-flight', rawId: 'fIjEjQYRgKr8QUEL', level: 10, types: ['weapon'] },
    { slug: 'compliant-gold', rawId: 'HMbpWNqksPhaxDHM', level: 12, types: ['weapon'], effect: 'reach-trait' },
    { slug: 'warped-by-rage', rawId: 'qsvtm35vkbB4wdUr', level: 12, types: ['body', 'worn'], effect: 'enlarge' },
    { slug: 'destined-victory', rawId: 'Q0A9V0zoY7MMXEqE', level: 14, types: ['worn'] },
    { slug: 'infinite-blades-celestial-arrow', rawId: 'h5JQvV8LEooQ5hvq', level: 14, types: ['weapon'] },
    { slug: 'crown-of-rule', rawId: 'WT8d5pjPVnh2LPxu', level: 16, types: ['worn', 'body'] },
    { slug: 'gift-of-the-immortal-herb', rawId: 'IqaVsxjR2bsR4OU2', level: 16, types: ['body'] },
    { slug: 'mark-of-the-sage', rawId: '8VSMh11XydSm8DbP', level: 16, types: ['worn'] },
    { slug: 'shroud-of-ghosts', rawId: 'KnKptBcTwN9yr4GT', level: 16, types: ['worn'] },
    { slug: 'branched-tree-of-pain', rawId: 'dfQdJIqngKIX24UV', level: 18, types: ['weapon'] },
    { slug: 'eternity-incinerating-blaze', rawId: 'qv5tqbukVm49kaxn', level: 18, types: ['weapon'] },
    { slug: 'seven-colored-cosmic-bridge', rawId: '3JDumHt2R62HFQFI', level: 18, types: ['weapon'] },
    { slug: 'sunwrecker', rawId: '9h4EmcrN4xrRydeG', level: 18, types: ['weapon'] },
];

export function getImbueDef(slugOrId: string): ImbueFeatDef | undefined {
    return IMBUE_FEATS.find(d => d.slug === slugOrId || d.rawId === slugOrId);
}

/**
 * Talenti "ikon" posseduti dal personaggio (al livello corrente).
 * Conta il livello della VOCE in character.feats[] (quando il talento e' stato preso), non quello del talento nel dato:
 * un talento di livello 4 preso al livello 8 resta inattivo scendendo sotto l'8 (invariante builder).
 */
export function getOwnedImbueFeats(character: Character): ImbueFeatDef[] {
    if (!isExemplarCharacter(character)) return [];
    const level = character.level || 1;
    const result: ImbueFeatDef[] = [];
    for (const f of getEffectiveFeats(character)) {
        const def = getImbueDef(f.featId);
        if (def && (f.level ?? def.level) <= level && !result.includes(def)) result.push(def);
    }
    return result;
}

/** Ikon scelti dal personaggio in cui il talento puo' essere impresso */
export function getEligibleImbueIkons(character: Character, def: ImbueFeatDef): string[] {
    return getUsableIkonIds(character).filter(id => {
        const ikon = getIkonById(id);
        return !!ikon && def.types.includes(ikon.type) && (!def.requiredIkon || def.requiredIkon === id);
    });
}

/** Ikon in cui e' impresso il talento (solo se ancora valido: selezionato e di tipo ammesso) */
export function getImbuedIkonId(character: Character, def: ImbueFeatDef): string | undefined {
    const id = character.exemplarIkons?.imbues?.[def.slug];
    return id && getEligibleImbueIkons(character, def).includes(id) ? id : undefined;
}

export function setImbue(character: Character, featSlug: string, ikonId: string | undefined): Character {
    const imbues = { ...(character.exemplarIkons?.imbues ?? {}) };
    if (ikonId) imbues[featSlug] = ikonId;
    else delete imbues[featSlug];
    return { ...character, exemplarIkons: { selectedIkons: [], ...character.exemplarIkons, imbues } };
}

export function setTwinSplit(character: Character, split: boolean): Character {
    return { ...character, exemplarIkons: { selectedIkons: [], ...character.exemplarIkons, twinSplit: split || undefined } };
}

/** The ikon Twin Stars is imbued into, while the player has it split in two */
function getTwinSplitIkonId(character: Character): string | undefined {
    if (!character.exemplarIkons?.twinSplit) return undefined;
    const def = getOwnedImbueFeats(character).find(d => d.slug === 'twin-stars');
    return def && getImbuedIkonId(character, def);
}

/** Twin Stars: ikon d'arma a una mano diviso in due copie? (le due meta' ottengono il tratto twin) */
export function isTwinSplitWeapon(character: Character, instanceId: string | undefined, hands?: number): boolean {
    if (hands === 2) return false;
    const ikonId = getTwinSplitIkonId(character);
    return !!ikonId && isIkonWeapon(character, ikonId, instanceId);
}

const lower = (s: string | undefined): string => String(s ?? '').toLowerCase();

// The type the weapon deals: its own, or the one a versatile trait lets it deal
const deals = (w: LoadedWeapon, type: 'bludgeoning' | 'piercing' | 'slashing'): boolean =>
    [type, type[0]].includes(lower(w.damageType)) || w.traits.some(t => lower(t) === `versatile-${type[0]}`);

/** The «Usage» line of each weapon ikon (class-features descriptions), read on the catalog weapon of an inventory entry */
const IKON_USAGE: Record<string, (w: LoadedWeapon) => boolean> = (() => {
    const melee = (w: LoadedWeapon): boolean => !((w.range ?? 0) > 0);
    const group = (w: LoadedWeapon, ...groups: string[]): boolean => groups.includes(lower(w.group));
    const base = (w: LoadedWeapon, ...bases: string[]): boolean => bases.includes(lower(w.baseItem));
    return {
        // Hands of the Wildling: «a melee free-hand weapon or a melee unarmed Strike»
        MhM6u4Stl0jV6CF2: w => melee(w) && w.traits.includes('free-hand'),
        // Shadow Sheath: «a one-handed thrown weapon of light Bulk or less»
        ktgzHtKoeUZ5H8KA: w => w.hands === 1 && w.bulk <= 0.1 && w.traits.some(t => /^thrown(-\d+)?$/.test(t)),
        // Unfailing Bow, Starshot: «a ranged weapon»
        Jm8L7uSM01pJxSiW: w => !melee(w),
        LC8i3ZJjhhKEHSLI: w => !melee(w),
        // Titan's Breaker: «any melee weapon in the club, hammer, or axe group, or any your melee unarmed Strikes that deals bludgeoning damage»
        jpS7wcMnBXK1rS4J: w => melee(w) && group(w, 'club', 'hammer', 'axe'),
        // Noble Branch: «a staff, bo staff, fighting stick, khakkara, or any weapon in the spear or polearm weapon group»
        ndSCXO9Dg57fmZIY: w => base(w, 'staff', 'bo-staff', 'fighting-stick', 'khakkhara') || group(w, 'spear', 'polearm'),
        // Mortal Harvest: «a sickle or any weapon from the axe, flail, or polearm group»
        HhDQOylStcEVZCNg: w => base(w, 'sickle') || group(w, 'axe', 'flail', 'polearm'),
        // Gleaming Blade: «a weapon in the sword or knife group, or a melee unarmed attack that deals slashing damage»
        o8Q7wWx2oKvKMi1s: w => group(w, 'sword', 'knife'),
        // Barrow's Edge: «melee weapon that deals slashing or piercing damage»
        LfgeEJgJdA8WAKV8: w => melee(w) && (deals(w, 'slashing') || deals(w, 'piercing')),
    };
})();

/** Only these Usage lines also allow melee unarmed Strikes. A weapon group alone never qualifies one. */
const UNARMED_USAGE: Record<string, (w: LoadedWeapon) => boolean> = {
    MhM6u4Stl0jV6CF2: () => true,
    jpS7wcMnBXK1rS4J: w => deals(w, 'bludgeoning'),
    o8Q7wWx2oKvKMi1s: w => deals(w, 'slashing'),
};

/** May this catalog weapon or unarmed Strike be the weapon of this ikon? */
export function ikonAdmitsWeapon(ikonId: string, weapon: LoadedWeapon): boolean {
    if (lower(weapon.category) === 'unarmed') return (weapon.range ?? 0) <= 0 && !!UNARMED_USAGE[ikonId]?.(weapon);
    return IKON_USAGE[ikonId]?.(weapon) ?? false;
}

/**
 * A saved link that points at the Handwraps of Mighty Blows (an old sheet: the catalog lists them as an unarmed weapon). They are not a Strike, so such a link
 * names no weapon: it reads as no link, and the ikon's damage stays an optional tick the player puts on the unarmed Strike
 */
export function isHandwrapsLink(character: Character, link: string): boolean {
    return link === HANDWRAPS_ID || (character.equipment ?? []).some(e => e.instanceId === link && e.id === HANDWRAPS_ID);
}

/** The inventory entries the ikon admits: what the player can link to it, one option per entry */
export function getIkonWeaponOptions(character: Character, ikonId: string): EquippedItem[] {
    const weapons = getWeapons();
    return ownedWeaponEntries(character).flatMap(o => {
        if (o.entry.id === HANDWRAPS_ID) return [];
        const weapon = weapons.find(w => w.id === o.entry.id);
        return weapon && ikonAdmitsWeapon(ikonId, weapon) ? [o.entry] : [];
    });
}

/** The sheet's Fist can be the weapon of an ikon whose «Usage» admits that unarmed Strike (it is no inventory entry: its link is FIST_WEAPON_ID) */
export function ikonAdmitsFist(character: Character, ikonId: string): boolean {
    return ikonAdmitsWeapon(ikonId, getFistWeapon(character));
}

/**
 * May this Strike be the weapon of the ikon («Usage» of the ikon)? With no weapon linked the ikon's damage is a tick on the Strikes that COULD be its weapon only
 * (Gleaming Blade: «Strikes with the gleaming blade», usage «a weapon in the sword or knife group, or a melee unarmed attack that deals slashing damage», War of
 * Immortals r. 1997-1999): never on the bludgeoning Fist. Granted unarmed Strikes cannot stand in for weapons. Unknown custom weapons keep the tick.
 */
export function strikeCouldBeIkonWeapon(character: Character, ikonId: string, weapon: { id?: string; instanceId?: string; category?: string; traits?: string[]; range?: number | null }): boolean {
    if (!IKON_USAGE[ikonId]) return true;
    if (weapon.id === FIST_WEAPON_ID) return ikonAdmitsFist(character, ikonId);
    if (isGrantedStrikeKey(weapon.id) && (weapon.category === 'unarmed' || weapon.traits?.includes('unarmed'))) {
        return !!UNARMED_USAGE[ikonId] && (weapon.range ?? 0) <= 0;
    }
    const loaded = weapon.id ? getWeapons().find(w => w.id === weapon.id) : undefined;
    return loaded ? ikonAdmitsWeapon(ikonId, loaded) : true;
}

/** How a Strike is matched with a bound weapon: the Fist (also when its Strike carries the `instanceId` of a saved `fist` entry), else its inventory entry */
export const strikeKey = (weapon: { id?: string; instanceId?: string }): string | undefined =>
    weapon.id === FIST_WEAPON_ID || isGrantedStrikeKey(weapon.id) ? weapon.id : weapon.instanceId;

/** These ids exist only on the derived Strike, never in the inventory. */
const isGrantedStrikeKey = (key?: string) => !!key && /^(?:granted|stance)-/.test(key);

/**
 * The entries that ARE the ikon («Ikons are items... intrinsically linked to you»): the linked one, when it is still there and the ikon admits it. With Twin
 * Stars split also the other half, which the sheet takes to be another copy of the same weapon (the one in hand first): «your ikon splits itself accordingly
 * into two corresponding halves... as if they were a single ikon»
 */
function getIkonWeaponKeys(character: Character, ikonId: string): string[] {
    const linked = character.exemplarIkons?.weaponItems?.[ikonId];
    // The modal only binds derived keys for unarmed Strikes. Ignore old weapon-only links without rewriting the plan.
    if (linked && isGrantedStrikeKey(linked)) return UNARMED_USAGE[ikonId] ? [linked] : [];
    if (linked === FIST_WEAPON_ID) return ikonAdmitsFist(character, ikonId) ? [FIST_WEAPON_ID] : [];
    const options = getIkonWeaponOptions(character, ikonId);
    const main = options.find(e => e.instanceId === linked);
    if (!main) return [];
    const keys = [main.instanceId!];
    if (getTwinSplitIkonId(character) === ikonId) {
        const copies = options.filter(e => e.id === main.id && e !== main);
        const other = copies.find(e => e.wielded) ?? copies[0];
        if (other) keys.push(other.instanceId!);
    }
    return keys;
}

/** Is the Strike with this key (`strikeKey`: inventory entry, or the Fist) made with the weapon of the ikon? */
export function isIkonWeapon(character: Character, ikonId: string, key: string | undefined): boolean {
    return !!key && getIkonWeaponKeys(character, ikonId).includes(key);
}

export function setSparkCastOut(character: Character, castOut: boolean): Character {
    return { ...character, exemplarIkons: { selectedIkons: [], ...character.exemplarIkons, sparkCastOut: castOut } };
}

/** Links the ikon to one inventory entry (its `instanceId`), or removes the link */
export function setIkonWeaponItem(character: Character, ikonId: string, instanceId: string | undefined): Character {
    const weaponItems = { ...(character.exemplarIkons?.weaponItems ?? {}) };
    if (instanceId) weaponItems[ikonId] = instanceId;
    else delete weaponItems[ikonId];
    return { ...character, exemplarIkons: { selectedIkons: [], ...character.exemplarIkons, weaponItems } };
}

/** La scintilla e' nell'ikon (attiva e non espulsa)? */
export function isSparkIn(character: Character, ikonId: string): boolean {
    const state = character.exemplarIkons;
    return !!state && state.activeIkon === ikonId && !state.sparkCastOut;
}

/**
 * The divine spark is in the ikon, or was cast out of it by its own Transcendence (the action that was just used: `transcendedIkon`). Foundry disables the
 * Transcendence actions of the ikon (`disabledIf: not divine-spark:<ikon>`) outside these two states.
 */
export function isSparkInOrJustCastOut(character: Character, ikonId: string): boolean {
    const state = character.exemplarIkons;
    return !!state && state.activeIkon === ikonId && (!state.sparkCastOut || state.transcendedIkon === ikonId);
}

/**
 * Compliant Gold (War of Immortals r. 1760): «If it already had the reach trait, it instead increases your reach by an additional 10 feet, instead of the usual
 * additional 5 feet»: the 5 feet MORE of the Strike made with the weapon of the imbued ikon (`instanceId` = the linked inventory entry), when the spark is in that ikon and
 * the weapon has the reach trait of its own in the catalogue (the one the immanence gives is the usual +5). 0 otherwise. Passive, no switch.
 */
export function compliantGoldExtraReach(character: Character, instanceId: string | undefined): number {
    if (!instanceId) return 0;
    const ikonId = getActiveImbues(character).find(i => i.def.slug === 'compliant-gold')?.ikonId;
    if (!ikonId || character.exemplarIkons?.weaponItems?.[ikonId] !== instanceId) return 0;
    const entry = (character.equipment ?? []).find(e => e.instanceId === instanceId);
    return entry && getWeapons().find(w => w.id === entry.id)?.traits.includes('reach') ? 5 : 0;
}

export interface ActiveImbue {
    def: ImbueFeatDef;
    ikonId: string;
}

/** Talenti impressi la cui immanenza e' attiva ora (scintilla nell'ikon impresso) */
export function getActiveImbues(character: Character): ActiveImbue[] {
    const out: ActiveImbue[] = [];
    for (const def of getOwnedImbueFeats(character)) {
        const ikonId = getImbuedIkonId(character, def);
        if (ikonId && isSparkIn(character, ikonId)) out.push({ def, ikonId });
    }
    return out;
}

/** Tratto scelto con Sanctified Soul (holy/unholy), se il talento e' posseduto e la scelta e' stata fatta */
export function getSanctifiedSoulTrait(character: Character): 'holy' | 'unholy' | undefined {
    if (!isExemplarCharacter(character)) return undefined;
    // Livello della voce del talento (quando e' stato preso), non quello del dato: invariante builder
    const level = character.level || 1;
    const feat = getEffectiveFeats(character).find(f => (f.featId === 'sanctified-soul' || f.featId === 'qV9sAyHN90uYu4OO') && (f.level ?? 1) <= level);
    if (!feat) return undefined;
    const values = [...(feat.choices ?? []), ...Object.values(feat.choiceMap ?? {})].map(v => String(v).toLowerCase());
    if (values.includes('holy')) return 'holy';
    if (values.includes('unholy')) return 'unholy';
    return undefined;
}

export type StrikeWeaponRef = Pick<WeaponLike, 'category'> & Partial<WeaponLike> & { id?: string };

/**
 * Tratti aggiunti a un Colpo dall'Esemplare:
 * - Sanctified Soul: i Colpi con Spirit Striking (liv. 7+) ottengono il tratto holy/unholy scelto.
 * - Immanenze attive con ikon legato all'arma (weaponItems):
 *   Hurl at the Horizon: thrown 15 ft, oppure +10 ft se l'arma ha gia' thrown-N;
 *   Compliant Gold: reach-N cresce di 5 ft, per reach semplice il bonus passa da compliantGoldExtraReach.
 */
export function getExemplarStrikeTraits(weaponTraits: string[], character: Character, weapon?: StrikeWeaponRef): string[] {
    if (!weapon || !isExemplarCharacter(character)) return weaponTraits;
    let traits = weaponTraits;
    const sanctified = getSanctifiedSoulTrait(character);
    if (sanctified && !getActiveEnergizedType(character) && !traits.includes(sanctified) && getSpiritStrikingBonus(character, { name: '', traits: [], ...weapon, category: weapon.category ?? '' })) {
        traits = [...traits, sanctified];
    }
    const key = strikeKey(weapon);
    if (!character.exemplarIkons?.weaponItems || !key) return traits;
    if (!traits.includes('twin') && isTwinSplitWeapon(character, key)) traits = [...traits, 'twin'];
    for (const { def, ikonId } of getActiveImbues(character)) {
        if (!isIkonWeapon(character, ikonId, key)) continue;
        if (def.effect === 'thrown-trait') {
            const thrown = traits.find(t => /^thrown(-\d+)?$/.test(t));
            if (!thrown) traits = [...traits, 'thrown-15'];
            else {
                const m = /^thrown-(\d+)$/.exec(thrown);
                if (m) traits = traits.map(t => (t === thrown ? `thrown-${Number(m[1]) + 10}` : t));
            }
        } else if (def.effect === 'reach-trait') {
            const fixed = fixedReachFt(traits);
            if (fixed !== undefined) traits = [...traits.filter(t => !/^reach(?:-\d+)?$/i.test(t)), `reach-${fixed + 5}`];
            else if (!traits.includes('reach')) traits = [...traits, 'reach'];
        }
    }
    return traits;
}

const ENERGIZED_DAMAGE: Record<string, string> = {
    air: 'slashing', cold: 'cold', earth: 'bludgeoning', electricity: 'electricity', fire: 'fire', metal: 'slashing',
    poison: 'poison', sonic: 'sonic', vitality: 'vitality', void: 'void', water: 'bludgeoning', wood: 'piercing',
};

/** Tratti energetici scelti con le copie di Energized Spark (senza duplicati) */
export function getEnergizedSparkTraits(character: Character): string[] {
    if (!isExemplarCharacter(character)) return [];
    const out: string[] = [];
    const level = character.level || 1;
    for (const f of getEffectiveFeats(character)) {
        if (f.grantedBy === EPITHET_SPARK_GRANT || (f.featId !== 'energized-spark' && f.featId !== '9rHQn9Hn8JhY2e4V')) continue;
        // Una copia presa a un livello piu' alto resta inattiva scendendo sotto quel livello (livello della voce)
        if ((f.level ?? 1) > level) continue;
        for (const v of [...(f.choices ?? []), ...Object.values(f.choiceMap ?? {})]) {
            const t = String(v).toLowerCase();
            if (ENERGIZED_DAMAGE[t] && !out.includes(t)) out.push(t);
        }
    }
    // Energized Spark concesso dall'epiteto di dominio (tratto scelto)
    const fromEpithet = getEpithetEnergizedTrait(character);
    if (fromEpithet && ENERGIZED_DAMAGE[fromEpithet] && !out.includes(fromEpithet)) out.push(fromEpithet);
    return out;
}

/** Tipo/tratto energetico attivo per il danno spirito (scelto al tavolo, solo tra quelli posseduti) */
export function getActiveEnergizedType(character: Character): { trait: string; damageType: string } | undefined {
    const chosen = character.exemplarIkons?.energizedType;
    if (!chosen || !getEnergizedSparkTraits(character).includes(chosen)) return undefined;
    return { trait: chosen, damageType: ENERGIZED_DAMAGE[chosen] };
}

export function setEnergizedType(character: Character, type: string | undefined): Character {
    return { ...character, exemplarIkons: { selectedIkons: [], ...character.exemplarIkons, energizedType: type || undefined } };
}

/**
 * Spark Transcendence (azione tracciata): usi la Trascendenza dell'ikon con la scintilla, che viene espulsa
 * (nessuna immanenza) e rende pronti gli effetti "dopo Spark Transcendence" degli epiteti.
 */
export function sparkTranscend(character: Character): Character {
    const ex = character.exemplarIkons;
    // La scintilla in un ikon non utilizzabile (4o sotto il livello di Additional Ikon) non si trascende
    if (!ex?.activeIkon || ex.sparkCastOut || !getUsableIkonIds(character).includes(ex.activeIkon)) return character;
    return { ...character, exemplarIkons: { ...ex, selectedIkons: ex.selectedIkons ?? [], sparkCastOut: true, epithetReady: true, transcendedIkon: ex.activeIkon } };
}

/** Shift Immanence (azione tracciata): metti la scintilla in un ikon scelto (anche per rimetterla dopo la Trascendenza). */
export function shiftImmanence(character: Character, ikonId: string): Character {
    const ex = character.exemplarIkons;
    if (!ex || !getUsableIkonIds(character).includes(ikonId)) return character;
    return { ...character, exemplarIkons: { ...ex, activeIkon: ikonId, sparkCastOut: false, epithetReady: false } };
}

export function setEpithetUsed(character: Character, epithetId: string, used: boolean): Character {
    const epithetUsed = { ...(character.exemplarIkons?.epithetUsed ?? {}) };
    if (used) epithetUsed[epithetId] = true;
    else delete epithetUsed[epithetId];
    return { ...character, exemplarIkons: { selectedIkons: [], ...character.exemplarIkons, epithetUsed } };
}

export function clearEpithetUsed(character: Character): Character {
    return { ...character, exemplarIkons: { selectedIkons: [], ...character.exemplarIkons, epithetUsed: {} } };
}

export function setEpithetEnergizedChoice(character: Character, trait: string | undefined): Character {
    return { ...character, exemplarEpithets: { ...character.exemplarEpithets, energizedChoice: trait || undefined } };
}

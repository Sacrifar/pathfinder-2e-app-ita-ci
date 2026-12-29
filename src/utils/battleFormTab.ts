/**
 * Pure logic of the Form tab (desktop): when the tab exists, which forms the character can pick and at which ranks.
 * Nothing here writes to the Character; activating / ending a form is utils/battleFormState.ts.
 *
 * Sources of a form (data/battleForms.ts families are named like the polymorph spell or feat, "Animal Form"):
 * - 'spell': the character has the polymorph spell (known, prepared, innate, focus...), cast at any rank from the form's own
 *   up to the highest rank the level allows (ceil(level / 2), at most 10);
 * - 'untamed-form': Druid with Untamed Form: the families the Druid feats unlock, ONLY at the Untamed Form rank
 *   (druidWildShape.ts `getAvailableWildShapeForms`, `getUntamedFormRank`);
 * - 'feat': a feat with its own form of the same name (Rampaging Form, Spirit Guide Form...), at the form's own rank, or a feat that
 *   gives a form spell's effects at a set rank (data/featBattleForms.ts: Rat Form, Form of the Bat, Elemental Transformation...);
 * - 'item': an item that casts the form spell (utils/itemBattleForms.ts: invested or held items, consumables, staves, wands,
 *   scrolls), at the item's rank and within its limit.
 * When the character matches no catalog family (the spell exists only as text: Avatar, Familiar Form), every family is
 * offered (`fallbackAll`) so the player can still pick one by hand.
 */

import type { Character } from '../types/character';
import { getBattleForms, getBattleFormsByFamily, getItemBattleForms, NO_SPELL_TRADITION, SPELL_TRADITION_FLAG, type BattleFormChoice, type BattleFormDef, type BattleFormSelection } from '../data/battleForms';
import { getFeatById, getFeats, getHeritageById, getSpellById } from '../data/pf2e-loader';
import { activeFeatGrants, effectiveFeatNames, featGrantsFor, grantCovers } from './featBattleFormGrants';
import { getEffectiveFeats } from './featSlotUsage';
import { getActiveApparitions } from './animistApparitions';
import { hasMonstrousInclinations, hasWindSeeker } from './animistSimpleFeats';
import { FOREST_FORM } from '../data/battleForms';
import { featFrequencyOverride } from './featFrequency';
import { getKineticistElements } from './kineticistElements';
import { getAvailableWildShapeForms, getUntamedFormRank, isWildShaped, getActiveWildShapeForm } from './druidWildShape';
import { hasBattleFormSource } from './inventorArmor';
import { allCharacterSpellIds, hasSpellOutsideInnates, storedSpellIds } from './characterSpellIds';
import { bardDedicationEntry, bardPreparation } from './esotericPolymath';
import { getFacelessTricksterSpells } from './facelessTrickster';
import { maxBattleFormRank } from './battleFormState';
import { getContentNameIt, getItTranslation } from '../data/translations';
import { localizeTrait } from './traitLabel';
import { inShownOrder } from './planOptionOrder';
import { DRAGON_TYPES, getDragonDiscipleType } from './dragonDisciple';
import { DISCIPLE_DRAGON_FORM, EXEMPLAR_DRAGON_FORM } from './innateRows';
import { getDraconicExemplarDragon } from './dragonbloodRef';
import type { BattleFormViewStrike } from './battleFormView';
import { getItemFormGrants, getItemFormGrantsFor, itemGrantCovers, type ItemFormGrant } from './itemBattleForms';
import type { FeatBattleFormGrant } from '../data/featBattleForms';

export type BattleFormPickSource = 'spell' | 'untamed-form' | 'feat' | 'item';

/** Highest spell rank the character can cast at (half the level rounded up, at most 10) */
export function maxCastableRank(character: Character): number {
    return maxBattleFormRank(character);
}

/** A battle form can be switched on: the Druid's own Wild Shape being on forbids a second polymorph at the same time */
export function canActivateBattleForm(character: Character): boolean {
    return !isWildShaped(character);
}

/** The tab exists: a form is on (even one the catalog does not know, so it can be ended), the Druid's Wild Shape is on in a battle form, or there is a source */
export function hasBattleFormTab(character: Character): boolean {
    if (character.battleForm) return true;
    if (isWildShaped(character) && getActiveWildShapeForm(character)?.formType !== 'humanoid') return true;
    return hasBattleFormSource(forFormTab(character)) || hasMorphStrikeSource(character) || hasFeatFormSource(character) || getItemFormGrants(character).length > 0;
}

// Only catalog families from the automatic repertoire open this tab. Avatar still counts
// for the manual armor switch, and an independently chosen Avatar keeps the fallback.
function forFormTab(character: Character): Character {
    const sc = character.spellcasting;
    if (!sc?.apparitionEntry) return character;
    const entry = sc.apparitionEntry;
    const knownSpells = entry.knownSpells.filter(id => {
        const spell = getSpellById(id);
        return spell && getBattleFormsByFamily(spell.name).length > 0;
    });
    return { ...character, spellcasting: { ...sc, apparitionEntry: { ...entry, knownSpells } } };
}

/**
 * A feat opens a form of the catalog without a spell: its own effect (the family is named like the feat: Rampaging Form, Spirit
 * Guide Form, whose feat has no polymorph trait or no "battle form" in its text) or the effects of a form spell at a set rank
 * (data/featBattleForms.ts). Kept apart from `hasBattleFormSource`, which also drives the manual "battle form" row of the situational panel.
 */
function hasFeatFormSource(character: Character): boolean {
    const { feats } = knownNames(character);
    if (activeFeatGrants(character, feats).length > 0) return true;
    return getBattleForms().some(d => feats.has(d.family));
}

/**
 * A spell that gives an attack the Form tab shows but is a morph, not a battle form (Devouring Dark Form, the Animist's vessel spell: no polymorph
 * trait, so `hasBattleFormSource` does not see it). It opens the tab without counting for the manual "battle form active" switch.
 */
function hasMorphStrikeSource(character: Character): boolean {
    const { spells } = knownNames(character);
    return spells.has(FOREST_FORM) || getBattleForms().some(d => d.ownStrikeRules.length > 0 && spells.has(d.family));
}

export interface BattleFormFamilyOption {
    family: string;
    forms: BattleFormDef[];
    sources: BattleFormPickSource[];
}

export interface BattleFormFamilyOptions {
    families: BattleFormFamilyOption[];
    /** No family of the catalog matches the character: all of them are listed */
    fallbackAll: boolean;
}

function knownNames(character: Character): { spells: Set<string>; feats: Set<string> } {
    const spells = new Set<string>();
    for (const id of allCharacterSpellIds(character)) {
        const spell = getSpellById(id);
        if (spell) spells.add(spell.name);
    }
    // talenti effettivi: uno sopra il livello attuale non apre la forma (invariante del builder)
    return { spells, feats: effectiveFeatNames(character) };
}

/** A variant that only a feat opens: the Kaiju shape of Monstrosity Form is Heart of the Kaiju's, not the spell's */
const VARIANT_NEEDS_FEAT: Record<string, string> = { 'Monstrosity Form (Kaiju)': 'Heart of the Kaiju' };

/**
 * A variant that depends on the heritage. Rampaging Form: «If you are a frozen wind kitsune, your form is ice instead of fire»
 * (the fire form is for every other kitsune, the ice one only for the Frozen Wind Kitsune).
 */
const VARIANT_HERITAGE: Record<string, { heritage: string; has: boolean }> = {
    'Rampaging Form': { heritage: 'Frozen Wind Kitsune', has: false },
    'Rampaging Form (Frozen Winds Kitsune)': { heritage: 'Frozen Wind Kitsune', has: true },
};

function heritageAllows(character: Character, def: BattleFormDef): boolean {
    const rule = VARIANT_HERITAGE[def.name];
    if (!rule) return true;
    const heritage = character.heritageId ? getHeritageById(character.heritageId)?.name : undefined;
    return (heritage === rule.heritage) === rule.has;
}

/**
 * The variants at least one source covers: a feat or an item that names its variants (Bat Form: the bat; Bag of Cats: the cat)
 * gives only those, and two limited sources add up
 */
export function coveredVariants(forms: BattleFormDef[], featGrants: FeatBattleFormGrant[], itemGrants: Pick<ItemFormGrant, 'family' | 'variants'>[]): BattleFormDef[] {
    return forms.filter(f => featGrants.some(g => grantCovers(g, f)) || itemGrants.some(g => itemGrantCovers(g, f)));
}

export function getBattleFormFamilyOptions(character: Character): BattleFormFamilyOptions {
    const { spells, feats } = knownNames(character);
    const formsOf = (family: string) => getBattleFormsByFamily(family).filter(d => (!VARIANT_NEEDS_FEAT[d.name] || feats.has(VARIANT_NEEDS_FEAT[d.name])) && heritageAllows(character, d));
    const untamed = new Set(getAvailableWildShapeForms(character).map(f => f.spellName));
    const grants = activeFeatGrants(character, feats);
    const items = getItemFormGrants(character);
    const byFamily = new Map<string, BattleFormFamilyOption>();
    if (spells.has(FOREST_FORM)) {
        const forms = formsOf(FOREST_FORM).filter(d => getBattleFormRankOptions(character, d, 'spell').length);
        if (forms.length) byFamily.set(FOREST_FORM, { family: FOREST_FORM, forms, sources: ['spell'] });
    }
    // The forms of an item's own activation only come from that item (never in the fallback list below)
    for (const def of [...getBattleForms(), ...getItemBattleForms()]) {
        if (byFamily.has(def.family)) continue;
        const sources: BattleFormPickSource[] = [];
        if (spells.has(def.family)) sources.push('spell');
        if (untamed.has(def.family)) sources.push('untamed-form');
        const familyGrants = grants.filter(g => g.family === def.family);
        if (feats.has(def.family) || familyGrants.length > 0) sources.push('feat');
        const fromItems = items.filter(g => g.family === def.family);
        if (fromItems.length > 0) sources.push('item');
        if (sources.length === 0) continue;
        let forms = formsOf(def.family);
        // The spell, Untamed Form and a feat with its own form give every variant
        if (!spells.has(def.family) && !untamed.has(def.family) && !feats.has(def.family)) forms = coveredVariants(forms, familyGrants, fromItems);
        // …but a spell known only as innates that name their variant (Form of the Beloved Mother: the snake) gives those, plus the other sources'
        const innates = untamed.has(def.family) || feats.has(def.family) ? undefined : innateOnlyRows(character, def.family, maxCastableRank(character));
        if (innates) forms = forms.filter(f => !f.variant || innates.some(i => allowsForm(i, f.variant!)) || coveredVariants([f], familyGrants, fromItems).length > 0);
        byFamily.set(def.family, { family: def.family, forms, sources });
    }
    if (byFamily.size > 0) return { families: [...byFamily.values()], fallbackAll: false };
    const all = new Map<string, BattleFormFamilyOption>();
    for (const def of getBattleForms()) {
        if (!all.has(def.family)) all.set(def.family, { family: def.family, forms: formsOf(def.family), sources: ['spell'] });
    }
    return { families: [...all.values()], fallbackAll: true };
}

/** Italian names of the Strikes of the forms (the keys of `strikes` in the Foundry data); a name not listed shows in English */
const STRIKE_NAME_IT: Record<string, string> = {
    tusk: 'Zanna', claw: 'Artiglio', jaws: 'Fauci', body: 'Corpo', stinger: 'Pungiglione', leg: 'Zampa', tentacle: 'Tentacolo', fangs: 'Zanne',
    wing: 'Ala', beak: 'Becco', talon: 'Sperone', fist: 'Pugno', horn: 'Corno', 'big-claw': 'Artiglio grande', 'little-claw': 'Artiglio piccolo',
    tail: 'Coda', antler: 'Palco', tongue: 'Lingua', hoof: 'Zoccolo', pincer: 'Chela', mandibles: 'Mandibole', foot: 'Piede', foreleg: 'Zampa anteriore',
    branch: 'Ramo', trunk: 'Proboscide', vine: 'Liana', pseudopod: 'Pseudopodo', leaf: 'Foglia', blade: 'Lama', boulder: 'Masso', wave: 'Onda',
    // Angel Form (Monadic Deva): Holy = Sacro, Mace = Mazza (equipment.it.json); the compound is a proposal to confirm
    'holy-mace': 'Mazza Sacra',
    gust: 'Folata', web: 'Ragnatela', thorns: 'Spine', 'tentacle-arm': 'Braccio tentacolare', 'cube-face': 'Faccia del cubo', tendril: 'Viticcio',
    // User decision (batch 2N, T23). `flaming-sword` is the label of Demon Form's `longsword`; the Erinys' real longsword keeps its weapon name
    boot: 'Stivale', 'hurled-debris': 'Detriti Scagliati', 'flaming-sword': 'Spada Fiammeggiante', 'metal-shard': 'Scheggia di Metallo',
    'sacred-armament': 'Armamento Sacro', sunbeam: 'Raggio di Sole', 'water-spout': 'Getto d\'Acqua', 'piercing-hymn': 'Inno Penetrante',
    // Same names as the summoned creatures' Strikes (creatures-summon.json); «Moonbeam» as the spell (spells.it.json)
    'aqueous-fist': 'Pugno Acquoso', beard: 'Barba', 'bone-shard': 'Scheggia d\'Osso', 'fire-mote': 'Granello di Fuoco',
    'lightning-lash': 'Frusta di Fulmini', moonbeam: 'Raggio Lunare', rock: 'Roccia', seed: 'Seme',
    // Monolith Mantle's Lithic Carapace, as the item's Italian text names it (equipment.it.json: «scheggia di cristallo»)
    'crystal-shard': 'Scheggia di Cristallo',
};

/** Types of resistances, weaknesses and immunities whose dictionary key is not `damage.<type>` */
const FORM_TYPE_KEY: Record<string, string> = {
    'cold-iron': 'damage.coldIron', 'critical-hits': 'damage.criticalHits', 'all-damage': 'damage.allDamage',
    'ghost-touch': 'defense.custom.ghostTouch', immobilized: 'gmCheat.cond.immobilized.name', 'axe-vulnerability': 'battleForm.type.axe-vulnerability',
};

/** Name of a resistance, weakness, immunity or exception of a form (Foundry slugs: `cold-iron`, `critical-hits`, `visual`) */
export function getBattleFormTypeLabel(type: string, language: string, t: (key: string) => string): string {
    const key = FORM_TYPE_KEY[type] ?? `damage.${type}`;
    const label = t(key);
    return label === key ? localizeTrait(type, language, t, true) : label;
}

/** Display name of a form's Strike: the Foundry label when it is plain text, else its slug (`PF2E.Weapon.Base.fist` -> fist); Italian from the table above */
export function getBattleFormStrikeName(slug: string, language: string, label?: string): string {
    const raw = label && !label.startsWith('PF2E.') ? label : (label?.split('.').pop() ?? slug);
    const key = raw.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[\s_]+/g, '-').toLowerCase();
    if (language === 'it' && STRIKE_NAME_IT[key]) return STRIKE_NAME_IT[key];
    const english = key.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    // A real weapon (Demon Form's Longspear) has its Italian name in the equipment translations ("Lancia Lunga")
    if (language === 'it') return getContentNameIt('equipment', english) ?? english;
    return english;
}

/** Spell ranks a form can be taken at from a source (never under the form's own rank) */
export function getBattleFormRankOptions(character: Character, def: BattleFormDef, source: BattleFormPickSource): number[] {
    if (source === 'untamed-form') {
        const rank = getUntamedFormRank(character);
        return rank >= def.rank ? [rank] : [];
    }
    // The item's own rank, also above what the character could cast
    if (source === 'item') return [...new Set(getItemFormGrantsFor(character, def).flatMap(g => g.ranks))].sort((a, b) => a - b);
    const max = maxCastableRank(character);
    if (source === 'spell' && def.forestShape) {
        if (def.rank > max) return [];
        const stalker = getActiveApparitions(character).includes('stalker-in-darkened-boughs');
        if (def.forestShape === 'Monstrosity Form' && (!stalker || !hasMonstrousInclinations(character))) return [];
        if (def.forestShape === 'Aerial Form' && (!stalker || !hasWindSeeker(character))) return [];
        return [max];
    }
    if (source === 'spell' && def.family === 'Devouring Dark Form'
        && character.spellcasting?.focusSpells?.some(id => getSpellById(id)?.name === def.family)) return [max];
    if (source === 'feat') {
        // The feat's own form at its rank; a form spell's effects at the rank the feat sets (data/featBattleForms.ts)
        const { feats } = knownNames(character);
        const ranks = new Set<number>();
        if (feats.has(def.family)) ranks.add(def.rank);
        for (const grant of activeFeatGrants(character, feats)) {
            if (!grantCovers(grant, def)) continue;
            if (grant.rank !== undefined && grant.rank >= def.rank) ranks.add(grant.rank);
            if (grant.upToMaxRank) for (let r = def.rank; r <= max; r++) ranks.add(r);
        }
        // A variant no feat covers (Bat Form with the aerial form spell too: the bird) is the spell's only
        return [...ranks].sort((a, b) => a - b);
    }
    // A spell the character has only as an innate spell (Stone Form, Shape of the Dragon...) is cast at the innate's own rank, not heightened freely
    const innates = innateOnlyRows(character, def.family, max);
    if (innates) {
        const ranks = innates.filter(i => !def.variant || allowsForm(i, def.variant)).flatMap(i => i.ranks);
        return [...new Set(ranks)].sort((a, b) => a - b).filter(r => r >= def.rank);
    }
    const entry = bardDedicationEntry(character);
    const bard = entry ?? (character.spellcasting?.archetypeCasting === 'Bard Archetype' ? character.spellcasting : undefined);
    if (bard) {
        const grant = getFacelessTricksterSpells(character, entry).find(s => getSpellById(s.id)?.name === def.family);
        if (grant && !storedSpellIds(character, true).has(grant.id)) {
            return Object.keys(bard.spellSlots).map(Number).filter(r => r >= def.rank && r >= grant.rank && bard.spellSlots[r]?.max);
        }
    }
    // A loan alone only opens its own rank. Other independent sources keep their ranks.
    const prep = bardPreparation(character);
    if (prep && !prep.signature) {
        const spell = getSpellById(prep.id);
        if (spell?.name === def.family && !allCharacterSpellIds(character, false).has(prep.id)) {
            return spell.rank >= def.rank && spell.rank <= max ? [spell.rank] : [];
        }
    }
    if (def.rank > max) return [];
    return Array.from({ length: max - def.rank + 1 }, (_, i) => def.rank + i);
}

/** One innate spell of a form: the ranks it is cast at and the forms its source limits it to (undefined = any) */
interface InnateForm { ranks: number[]; only?: string[] }

const allowsForm = (innate: InnateForm, key: string) => !innate.only || innate.only.includes(key.toLowerCase());

/**
 * `InnateSpell.formOnly` with its stand-ins resolved on the character. Shape of the Dragon: the Dragon Disciple's dragon. Form of the Dragon:
 * the draconic exemplar, plus every dragon of the tradition of a Dragonblood lineage feat. Nothing picked yet: the form is open.
 */
function innateFormKeys(character: Character, formOnly: string[] | undefined, spellName: string): string[] | undefined {
    const disciple = formOnly?.includes(DISCIPLE_DRAGON_FORM);
    if (!disciple && !formOnly?.includes(EXEMPLAR_DRAGON_FORM)) return formOnly;
    const options = getBattleFormsByFamily(spellName).flatMap(f => f.choices.flatMap(c => c.options));
    const dragon = disciple ? getDragonDiscipleType(character) : getDraconicExemplarDragon(character);
    if (!dragon || !options.some(o => o.key === dragon)) return undefined;
    if (disciple) return [dragon];
    const feats = effectiveFeatNames(character);
    const traditions = ['Arcane', 'Divine', 'Occult', 'Primal'].filter(t => feats.has(`${t} Dragonblood`)).map(t => t.toLowerCase());
    return [dragon, ...options.filter(o => !!o.data?.tradition && traditions.includes(o.data.tradition)).map(o => o.key)];
}

/**
 * The innate spells of a form spell the character has ONLY as innate spells: each is cast at its fixed rank (`heightenedRank`, set by the
 * source: «heightened to half your level rounded up», a level table...), at one of the ranks picked at casting (`castRanks`) or else at the
 * spell's own rank; an innate cantrip or focus spell heightens like any cantrip. `undefined` when the spell also comes from another source
 * (known, prepared, focus, spellbook...): then any rank up to the highest the level allows, and any form.
 */
function innateOnlyRows(character: Character, spellName: string, max: number): InnateForm[] | undefined {
    const innates = (character.spellcasting?.innateSpells ?? [])
        .map(s => ({ entry: s, spell: getSpellById(s.spellId) }))
        .filter(s => s.spell?.name === spellName);
    if (innates.length === 0 || hasSpellOutsideInnates(character, spellName)) return undefined;
    return innates.map(({ entry, spell }) => {
        const heightens = spell!.rank === 0 || spell!.traits.includes('cantrip') || spell!.traits.includes('focus');
        const only = innateFormKeys(character, entry.formOnly, spellName);
        return { ranks: heightens ? [max] : entry.castRanks ?? [entry.heightenedRank ?? spell!.rank], ...(only?.length ? { only } : {}) };
    });
}

/** Casting conditions of a form spell the character has only as innate spells (Phoenix's Flight: the familiar adjacent), for the Form tab */
export function innateFormConditions(character: Character, spellName: string): string[] {
    if (hasSpellOutsideInnates(character, spellName)) return [];
    return [...new Set((character.spellcasting?.innateSpells ?? [])
        .filter(s => s.conditionKey && getSpellById(s.spellId)?.name === spellName)
        .map(s => s.conditionKey!))];
}

/**
 * The picks of a form the tab offers for this source and rank: no tradition pick for Untamed Form (a primal spell), no option the spell
 * gives only from a higher rank (Devouring Dark Form's shark from the 2nd), and for a feat that ties the pick to the kinetic gate
 * (Elemental Transformation: «an elemental form spell with the same trait as your kinetic element») only the character's elements.
 * A pick left with no option is dropped.
 */
export function getBattleFormChoices(character: Character, def: BattleFormDef, source: BattleFormPickSource, rank: number): BattleFormChoice[] {
    const kineticFlags = new Set(source === 'feat'
        ? featGrantsFor(character, def, rank).map(g => g.kineticElementChoice).filter((f): f is string => !!f)
        : []);
    const elements = kineticFlags.size > 0 ? getKineticistElements(character) : [];
    // Dragon Transformation: the dragon of the barbarian's dragon instinct (no instinct dragon picked yet: every dragon)
    const dragonFlags = new Set(source === 'feat'
        ? featGrantsFor(character, def, rank).map(g => g.dragonInstinctChoice).filter((f): f is string => !!f)
        : []);
    const dragon = character.barbarianInstinctChoice?.dragonType;
    // The spell only from innates that each name their form at this rank (Stone Form: earth): only those forms
    const innates = source === 'spell' ? innateOnlyRows(character, def.family, maxCastableRank(character))?.filter(i => i.ranks.includes(rank)) : undefined;
    const innateForms = innates?.length && innates.every(i => i.only) ? new Set(innates.flatMap(i => i.only!)) : undefined;
    // True Shapeshifter: the options the feat's grants name (the kaiju, and the green man with Plant Shape)
    const grantOptions = source === 'feat' ? featGrantsFor(character, def, rank).map(g => g.choiceOptions) : [];
    const allowed = (flag: string, key: string) => !grantOptions.some(o => o?.[flag]) || grantOptions.some(o => o?.[flag]?.includes(key));
    const darkForm = def.family === 'Devouring Dark Form';
    const monstrous = darkForm && hasMonstrousInclinations(character) && getActiveApparitions(character).includes('lurker-in-devouring-dark');
    return def.choices
        .filter(c => !(c.flag === SPELL_TRADITION_FLAG && source === 'untamed-form'))
        .map(c => ({
            ...c,
            options: c.options.filter(o => (o.minRank ?? 0) <= rank && allowed(c.flag, o.key)
                && (!darkForm || monstrous || (o.key !== 'cave-worm' && o.key !== 'sea-serpent'))
                // …on the choice that names the form only (not the tradition or any other pick)
                && (!innateForms || !c.options.some(x => innateForms.has(x.key)) || innateForms.has(o.key))
                // No gate picked yet: nothing to narrow
                && (!kineticFlags.has(c.flag) || elements.length === 0 || elements.includes(o.key))
                && (!dragonFlags.has(c.flag) || !dragon || !c.options.some(x => x.key === dragon) || o.key === dragon)),
        }))
        .filter(c => c.options.length > 0);
}

/** Name of the feat or heritage that gives a form (BattleFormSelection.grantedBy), in the UI language */
export function getBattleFormGrantName(name: string, language: string): string {
    if (language !== 'it') return name;
    return getFeats().find(f => f.name === name)?.nameIt || getItTranslation('heritage', name).nameIt || name;
}

/** Frequency the feat's text writes but its Foundry data has not (`system.frequency` null) */
const FEAT_FREQUENCY_FROM_TEXT: Record<string, { max: number; per: string }> = {
    // «Once per day, when you Change Shape into a fox, you can instead gain the effects of…»
    'Rampaging Form': { max: 1, per: 'day' },
    // «Once per day you can cast nature incarnate, even if you don't have it prepared»
    'True Shapeshifter': { max: 1, per: 'day' },
    // «Once per day, you can cast 7th-rank dragon form as an innate arcane spell»
    'Shape of the Cloud Dragon': { max: 1, per: 'day' },
};

/** «once per day», «3 times per day», «once per hour» from the feat frequency texts of the sheet (feats.frequency*) */
function frequencyText(max: number, per: string, t: (key: string) => string): string {
    return max !== 1
        ? t('feats.frequencyUses').replace('{n}', String(max)).replace('{per}', t(`feats.frequencyPer.${per}`))
        : t(`feats.frequencyInterval.${per}`);
}

/**
 * How often the source of the form can be used, as the line the tab shows («una volta al giorno»), or undefined when it has no limit the
 * sheet knows. Source 'feat': the frequency of the feat that gives the form (its Foundry `system.frequency`, with the interval another feat
 * shortens, featFrequency.ts). Source 'spell': the uses of the innate spell with the form's name, when the character has one. The app keeps
 * no counter: it is a reminder.
 */
export function getBattleFormFrequency(
    character: Character, def: BattleFormDef, selection: Pick<BattleFormSelection, 'source' | 'grantedBy'>, t: (key: string) => string,
): string | undefined {
    if (selection.source === 'feat') {
        const name = selection.grantedBy;
        const feat = name ? getFeats().find(f => f.name === name) : undefined;
        const owned = feat ? getEffectiveFeats(character).find(f => f.featId === feat.id || f.featId === feat.rawId || getFeatById(f.featId)?.name === feat.name) : undefined;
        if (!feat || !owned) return undefined;
        const base = feat.frequency ?? FEAT_FREQUENCY_FROM_TEXT[feat.name];
        if (!base) return undefined;
        const per = featFrequencyOverride(character, owned)?.per ?? base.per;
        return frequencyText(base.max ?? 1, per, t);
    }
    if (selection.source === 'spell') {
        const innate = (character.spellcasting?.innateSpells ?? []).find(s => getSpellById(s.spellId)?.name === def.family);
        if (!innate) return undefined;
        if (innate.itemFrequency) {
            const text = t(`customItem.spellFrequency.${innate.itemFrequency}`);
            return text.charAt(0).toLowerCase() + text.slice(1);
        }
        if (innate.maxUses >= 999) return undefined;
        return frequencyText(innate.maxUses, 'day', t);
    }
    // An item's own activation (Monolith Mantle: «Frequency once per day»)
    if (selection.source === 'item' && getItemFormGrantsFor(character, def).some(g => g.oncePerDay)) return frequencyText(1, 'day', t);
    return undefined;
}

/** Last part of a Foundry label key (`PF2E.TraitAir` -> `TraitAir`, `PF2E.Dragon.Bog` -> `Bog`) */
function labelTail(label: string | undefined, key: string): string {
    return label?.split('.').pop() || key;
}

/** Italian names of ChoiceSet options by Foundry label (user decision 2026-11-20) */
const BATTLE_FORM_CHOICE_LABEL_IT: Record<string, string> = {
    'PF2E.BattleForm.AngelForm.ChoiceSet.Choral': 'Corale',
    // «Verme delle Caverne» is the name the prerequisites already use (prerequisiteFixedIt.ts)
    'PF2E.BattleForm.MonstrosityForm.ChoiceSet.CaveWorm': 'Verme delle Caverne',
    'PF2E.NPCAbility.ChangeShape.Form.CaveWorm': 'Verme delle Caverne',
    // As the spell's Italian text names it (spells.it.json); the kaiju keeps its name
    'PF2E.BattleForm.NatureIncarnate.GreenMan': 'Uomo Verde',
    // Creatures with an Italian name: the ones of the creature names (data/i18n/creature-names); daemons, demons, devils and the other proper names stay
    'PF2E.BattleForm.FeyForm.ChoiceSet.Dryad': 'Driade',
    'PF2E.BattleForm.FeyForm.ChoiceSet.Naiad': 'Naiade',
    'PF2E.BattleForm.FeyForm.ChoiceSet.Unicorn': 'Unicorno',
    'PF2E.BattleForm.MonstrosityForm.ChoiceSet.Phoenix': 'Fenice',
    'PF2E.BattleForm.MonstrosityForm.ChoiceSet.SeaSerpent': 'Serpente di Mare',
    'PF2E.NPCAbility.ChangeShape.Form.SeaSerpent': 'Serpente di Mare',
    'PF2E.BattleForm.OozeForm.ChoiceSet.BlackPudding': 'Budino Nero',
    'PF2E.BattleForm.OozeForm.ChoiceSet.GelatinousCube': 'Cubo Gelatinoso',
    'PF2E.BattleForm.OozeForm.ChoiceSet.GrayOoze': 'Melma Grigia',
    'PF2E.BattleForm.OozeForm.ChoiceSet.OchreJelly': 'Gelatina Ocra',
    'PF2E.BattleForm.WormForm.PurpleWorm': 'Verme Purpureo',
    'PF2E.BattleForm.WormForm.Hybrid': 'Ibrido',
    'PF2E.BattleForm.CosmicForm.Moon': 'Luna',
    'PF2E.BattleForm.CosmicForm.Sun': 'Sole',
    'PF2E.BattleForm.Attack.Tentacle': 'Tentacolo',
    'PF2E.NPCAbility.ChangeShape.Form.Shark': 'Squalo',
    'PF2E.NPCAbility.ChangeShape.Form.Elemental.Water.Elemental': 'Elementale',
};

/** English fallback label: `black-pudding` / `BlackPudding` -> "Black pudding" */
function humanizeChoiceKey(raw: string): string {
    const base = raw.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').toLowerCase();
    return base.charAt(0).toUpperCase() + base.slice(1);
}

/**
 * Label of one option of a form's ChoiceSet. Foundry labels of a trait (`PF2E.TraitAir`) are localized as the trait is in the
 * rest of the app ("Air" / "Aria"), the ones of a weapon (`PF2E.Weapon.Base.claw`) as the form Strikes ("Claw" / "Artiglio");
 * any other label (creature, dragon) is shown in English, humanized.
 */
export function getBattleFormChoiceOptionLabel(key: string, label: string | undefined, language: string, t?: (key: string) => string): string {
    return battleFormChoiceOptionText(key, label, language, t);
}

/** The options of a form's pick as its menu lists them: in Italian, by the shown name when the English list is alphabetical */
export function getBattleFormChoiceOptions(
    options: ReadonlyArray<{ key: string; label?: string }>, language: string, t?: (key: string) => string,
): Array<{ value: string; label: string }> {
    const shown = options.map(o => ({ value: o.key, label: battleFormChoiceOptionText(o.key, o.label, language, t) }));
    return inShownOrder(shown, options.map(o => battleFormChoiceOptionText(o.key, o.label, 'en')), language);
}

function battleFormChoiceOptionText(key: string, label: string | undefined, language: string, t?: (key: string) => string): string {
    // Options of the pick "tradition the spell was cast with" (data/battleForms.ts SPELL_TRADITION_FLAG)
    if (key === NO_SPELL_TRADITION) return t ? t('battleForm.noTradition') : 'None';
    if (!label && ['arcane', 'divine', 'occult', 'primal'].includes(key)) return t ? t(`traditions.${key}`) : humanizeChoiceKey(key);
    const tail = labelTail(label, key);
    if (label?.startsWith('PF2E.Trait') && tail.startsWith('Trait') && tail.length > 5) {
        return localizeTrait(tail.slice(5).toLowerCase(), language, t, true);
    }
    if (label?.startsWith('PF2E.Weapon.Base.')) return getBattleFormStrikeName(tail.toLowerCase(), language, label);
    // Dragon kinds (`PF2E.Dragon.Bog`): the names of the Dragon Disciple table («Palude»)
    if (language === 'it' && label?.startsWith('PF2E.Dragon.')) {
        const dragon = DRAGON_TYPES[tail.toLowerCase()];
        if (dragon) return dragon.nameIt;
    }
    // Italian names of the other options the user approved (Angel Form: the choir «Choral» is «Corale»; Balisse, Kuribu and Tennin stay as they are)
    if (language === 'it' && label && label in BATTLE_FORM_CHOICE_LABEL_IT) return BATTLE_FORM_CHOICE_LABEL_IT[label];
    return humanizeChoiceKey(tail);
}

/** i18n key of the title of a ChoiceSet picker, from its flag (every other form asks to pick the form: `battleForm.choice.form`) */
export function getBattleFormChoiceTitleKey(flag: string): string {
    if (flag === 'spellEffectElementalForm') return 'battleForm.choice.element';
    if (flag === 'dragonForm') return 'battleForm.choice.dragon';
    if (flag === 'spiritGuideForm') return 'battleForm.choice.strike';
    if (flag === SPELL_TRADITION_FLAG) return 'battleForm.choice.tradition';
    return 'battleForm.choice.form';
}

/**
 * Switches of the target-dependent extra dice belong to ONE form + rank + picks (+ whether it is active): the ids of the extras
 * (`<strike>-<n>`) repeat between forms, so a switch left on must not carry over to another form, rank, pick or activation.
 */
export interface BattleFormSwitchState { key: string; ids: string[] }

export function battleFormSwitchKey(selection: Pick<BattleFormSelection, 'formId' | 'rank' | 'choices'> | undefined, active: boolean): string {
    if (!selection) return '';
    const picks = Object.entries(selection.choices ?? {}).sort(([a], [b]) => a.localeCompare(b));
    return `${active ? 'on' : 'preview'}|${selection.formId}|${selection.rank}|${JSON.stringify(picks)}`;
}

/** The switches that are on for this key: a state saved under another key counts as all off */
export function getSwitchedOn(state: BattleFormSwitchState, key: string): ReadonlySet<string> {
    return new Set(state.key === key ? state.ids : []);
}

export function toggleSwitch(state: BattleFormSwitchState, key: string, id: string): BattleFormSwitchState {
    const ids = new Set(state.key === key ? state.ids : []);
    if (ids.has(id)) ids.delete(id); else ids.add(id);
    return { key, ids: [...ids] };
}

/** Formula of the damage button of a Strike: the form's damage, the always-on extra dice and the conditional ones the player switched on */
export function getBattleFormDamageRollFormula(strike: Pick<BattleFormViewStrike, 'damage' | 'extras'>, switchedOn: ReadonlySet<string>): string {
    return [strike.damage.totalFormula, ...strike.extras.filter(e => e.kind === 'conditional' && switchedOn.has(e.id)).map(e => e.formula)].join('+');
}

/**
 * Label of one target atom of an extra damage die (`target:condition:off-guard` -> "Off-Guard" / "Impreparato",
 * `target:trait:animal` -> "Animal" / "Animale"). Conditions reuse the condition names of the GM cheat sheet.
 */
export function getBattleFormTargetAtomLabel(atom: string, language: string, t: (key: string) => string): string {
    const condition = atom.match(/^target:condition:(.+)$/)?.[1];
    if (condition) {
        const name = t(`gmCheat.cond.${condition}.name`);
        return name === `gmCheat.cond.${condition}.name` ? humanizeChoiceKey(condition) : name;
    }
    const trait = atom.match(/^target:trait:(.+)$/)?.[1];
    if (trait) return localizeTrait(trait, language, t, true);
    return humanizeChoiceKey(atom.replace(/^target:/, ''));
}

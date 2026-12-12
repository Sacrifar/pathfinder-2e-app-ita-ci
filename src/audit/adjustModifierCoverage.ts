// K16, lotto E3: classificazione delle regole AdjustModifier. Una AdjustModifier ritocca un modificatore GIA' ESISTENTE (lo trova per `slug` e selettore):
// e' coperta se la scheda ha quel modificatore e il lettore generico (src/utils/adjustModifierRules.ts, featAdjustModifiers.ts) lo ritocca; se il modificatore
// non lo genera la scheda (penalita' di armatura, `no-compass`, `kickback`...) non c'e' nulla da ritoccare e la forma e' una lacuna o un'ignorata con motivo.
import { getFeats, getGear, getArmor, getShields, getWeapons, getHeritages, getBackgrounds } from '../data/pf2e-loader';
import { getEffectLibrary } from '../data/effectLibrary';
import { foundrySlug } from '../utils/foundrySlug';
import { selectorsOverlap } from '../utils/adjustModifierRules';

interface RuleLike { key?: string; slug?: unknown; selector?: unknown; selectors?: unknown; mode?: unknown; value?: unknown; suppress?: unknown; predicate?: unknown; [k: string]: unknown }
export interface AdjustOccurrence { category: string; item: string; rule: RuleLike }

const selectorsOf = (rule: RuleLike): string[] => [rule.selector, rule.selectors].flat().filter((s): s is string => typeof s === 'string' && s.length > 0);

/**
 * Talenti, privilegi e oggetti il cui AdjustModifier e' gia' scritto a mano in un modulo con un test proprio (non passano dal lettore generico):
 * nome inglese -> dove e' letto / il test che lo prova. Il lotto non ha riscritto questi test; il rilevatore li conta coperti perche' c'e' un lettore dedicato.
 */
export const HAND_CODED_ADJUST: Record<string, string> = {
    'Elegant Buckler': 'sheetStats.getAC, raised buckler +2 (swashbucklerFixes.test.ts)',
    'Sure-Footed': 'sheetStats.getAC, no clumsy penalty to AC in medium/heavy armor (guardianFixes.test.ts)',
    'Mighty Bulwark': 'guardianSimpleFeats / armorFormEffects (guardianFixes.test.ts, armorFormEffects.test.ts)',
    "Guard's Fury": 'barbarianRage.getRageDamageBonus + situational row (situationalToggleCoverage.audit.test.ts)',
    'Elemental Evolution': 'barbarianRage, rage damage type (barbarianFeatEffects.test.ts)',
    'Animal Skin': 'sheetStats.getAnimalSkinAc (barbarianFeatEffects.test.ts)',
    'Scales of the Dragon': 'recalcDefenses (recalcDefenses.test.ts)',
    'Scales of Steel': 'recalcModifiers / sheetStats (reviewFixes.test.ts)',
    'Scaly Hide': 'sorcerer/dragonblood (sorcererCrossblood.test.ts, sorcererBloodMagicEffects.test.ts)',
    'Triple Shot': 'fighterStrikeModifiers (fighterStrikeModifiers.test.ts)',
    'Fearsome Brute': 'fighterStrikeModifiers (fighterStrikeModifiers.test.ts)',
    'Gruesome Strike': 'championFeatEffects (championFeatEffects.test.ts)',
    'Oath of the Slayer': 'championFeatEffects (championFeatEffects.test.ts)',
    'Distant Archer': 'rangeIncrement (rangeIncrement.test.ts)',
    'Far Throw': 'rangeIncrement (rangeIncrement.test.ts, rangeSeguiti.test.ts)',
    'Triangulate': 'rangeIncrement (rangeIncrement.test.ts)',
    'Crossbow Crack Shot': 'featOptionPicks (featOptionPicks.test.ts)',
    'Calculated Splash': 'alchemist splash (alchemistFixes.test.ts)',
    'Versatile Vial': 'alchemist splash (alchemistFixes.test.ts)',
    "Sniper's Aim": 'gunslingerPrecision (gunslingerPrecision.test.ts)',
    'Assured Knowledge': 'generalActiveFeats (generalActiveFeats.test.ts)',
    'Rearing Display': 'featOptionPicks (featOptionPicks.test.ts)',
    // Lotto F3: penalita' dell'armatura (Velocita' e Furtivita') in inventorArmor.applyArmorPenaltyFeats
    'Unburdened Iron': 'inventorArmor.getEffectiveArmorPenalties (armorPenaltyFeats.test.ts)',
    'Hellknight Mobility': 'inventorArmor.getEffectiveArmorPenalties (armorPenaltyFeats.test.ts)',
    'Armored Stealth': 'inventorArmor.getEffectiveArmorPenalties (armorPenaltyFeats.test.ts)',
    // Il selettore del modificatore e' una scelta del giocatore (`{item|flags...}`): il confronto per selettore non lo vede
    'Keen Follower': 'featAdjustModifiers.listEffectAdjustments (keenFollower.test.ts)',
    'Undead Slayer': 'weaponOptionalModifiers, AdjustModifier multiply (weaponFormulaRules.test.ts)',
    // Lotto 1I-a: l'Animale Nuotatore acquatico non ha il -2 del Combattimento Acquatico con i Colpi senz'armi
    'Swimming Animal': 'weaponOptionalModifiers.ignoresAquaticPenalty (heritageStrikes1ia.test.ts)',
};
// Non qui, perche' le legge il lettore generico (modificatore con lo stesso slug in un effetto della libreria, nello stesso talento o in un altro): Scout Dedication,
// Unwavering Guide (Effect: Scout), Dueling/Twin Parry, Raise Haft, Defensive Armaments, Aldori Parry, Flowing Palm Deflection, Protective Sheath (Effect: Parry),
// Cobra Envenom (Stance: Cobra Stance), Twitchy, United Assault. Test: effectAdjustModifiers.test.ts, parryEffect.test.ts, adjustModifierRules.test.ts.

type IndexEntry = { selectors: string[] };
let SLUG_INDEX: Map<string, IndexEntry[]> | undefined;

/** `slug` -> selettori delle FlatModifier di ogni fonte che la scheda legge (una FlatModifier senza `slug` ha quello dell'oggetto, come in Foundry). */
function slugIndex(): Map<string, IndexEntry[]> {
    if (SLUG_INDEX) return SLUG_INDEX;
    const map = new Map<string, IndexEntry[]>();
    const add = (name: string, rules: unknown) => {
        if (!Array.isArray(rules)) return;
        for (const r of rules as RuleLike[]) {
            if (r?.key !== 'FlatModifier') continue;
            const slug = typeof r.slug === 'string' && r.slug ? r.slug : foundrySlug(name);
            (map.get(slug) ?? map.set(slug, []).get(slug)!).push({ selectors: selectorsOf(r) });
        }
    };
    for (const list of [getFeats(), getGear(), getArmor(), getShields(), getWeapons(), getHeritages(), getBackgrounds()] as Array<Array<{ name: string; rules?: unknown }>>) {
        for (const x of list) add(x.name, x.rules);
    }
    for (const e of getEffectLibrary()) add(e.name, e.rules);
    SLUG_INDEX = map;
    return map;
}

/** La scheda ha un modificatore con questo slug e almeno un selettore in comune (anche con un selettore che la scheda mappa come quello della regola) */
function hasTarget(slug: string, selectors: string[]): boolean {
    return (slugIndex().get(slug) ?? []).some(t => selectorsOverlap(selectors, t.selectors));
}

const PENALTY_ATOM = /^penalty:slug:(?:clumsy|enfeebled|frightened|sickened|stupefied|drained)$/;
const CONDITION_SLUGS = ['clumsy', 'enfeebled', 'frightened', 'sickened', 'stupefied', 'drained'];

/** Il predicato e' fatto dei soli `penalty:slug:<condizione di stato>` (da soli o in un `or`): riduzione di penalita' di una condizione (computeConditionPenaltyRelief) */
function onlyConditionPenaltyAtoms(predicate: unknown): boolean {
    if (typeof predicate === 'string') return PENALTY_ATOM.test(predicate);
    if (Array.isArray(predicate)) return predicate.length > 0 && predicate.every(onlyConditionPenaltyAtoms);
    if (predicate && typeof predicate === 'object') {
        const keys = Object.keys(predicate);
        return keys.length === 1 && keys[0] === 'or' && onlyConditionPenaltyAtoms((predicate as { or: unknown }).or);
    }
    return false;
}

/** Forma non coperta di una AdjustModifier (`null` = letta dalla scheda o gestita a mano). */
export function adjustModifierForm(o: AdjustOccurrence): string | null {
    const rule = o.rule;
    if (HAND_CODED_ADJUST[o.item]) return null;
    const selectors = selectorsOf(rule);
    const selectorLabel = selectors.join('|') || '?';
    const slug = typeof rule.slug === 'string' && rule.slug ? rule.slug : undefined;
    const mode = rule.suppress === true ? 'suppress' : String(rule.mode ?? '?');
    // Effetti della libreria (e relative aure): Vapor Form / Body of Air tolgono il bonus oggetto alla CA (effectInstances.isAcSuppression); gli altri effetti non leggono AdjustModifier proprie
    if (o.category === 'effects' || o.category === 'auraEffects') {
        if (rule.suppress === true && selectors.length === 1 && selectors[0].toLowerCase() === 'ac' && JSON.stringify(rule.predicate ?? '').includes('bonus:type:')) return null;
        // Le AdjustModifier proprie di un effetto della libreria non passano dalle istanze degli effetti (EFFECT_RULE_KEYS): Serene Mutagen resta fuori
        return `effect:${mode}:${slug ?? selectorLabel}`;
    }
    // Riduzione della penalita' di una condizione di stato: Sanguine Tenacity, No Stranger to Death (senza slug) e Svetocher (slug = la condizione)
    if (mode === 'add' && typeof rule.value === 'number' && rule.value > 0) {
        if (!rule.predicate && slug && CONDITION_SLUGS.includes(slug)) return null;
        if (!slug || CONDITION_SLUGS.includes(slug)) { if (onlyConditionPenaltyAtoms(rule.predicate)) return null; }
    }
    if (mode === 'suppress') return `suppress:${selectorLabel}${slug ? `:${slug}` : ''}`;
    if (!slug) return `no-slug:${mode}:${selectorLabel}`;
    if (!hasTarget(slug, selectors)) return `no-target:${slug}:${selectorLabel}`;
    // Il modificatore c'e': il valore deve potersi calcolare dalla scheda (numero o formula sulla scheda), non dall'arma o dal bersaglio
    const v = rule.value;
    if (typeof v === 'string' && /@(?:weapon|target)\b/.test(v)) return `value:${slug}`;
    return null;
}

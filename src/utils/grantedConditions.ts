/**
 * Condizioni concesse da `GrantItem` (lotto F3, decisione del coordinatore 2026-11-23): le regole `inMemoryOnly` di un oggetto, di un talento o di un effetto della libreria
 * che impongono una condizione che CAMBIA I NUMERI del personaggio (Holy Chain: Drained 2 a chi è unholy; Axe of the Dwarven Lords: Stupefied 4 a chi non è un nano;
 * Ceremony of Growth, Dire Growth, Scion Transformation, Giant Catch Pole, Enlarge: Clumsy 1 finché l'effetto o l'oggetto è attivo) diventano condizioni DERIVATE:
 * entrano in `getEffectiveConditions` (e in `withDerivedConditions`, letta dai PF massimi con Drained, dalla Velocità con Encumbered e dai fatti `self:condition:*`)
 * come quelle dell'Oracolo, mai sotto il valore messo a mano, con la fonte («Maldestro 1, da: Axe of the Dwarven Lords»), e non sono voci del pannello situazionale.
 * Una regola conta solo se il suo predicato è decisamente vero per la scheda (`pass`): un atomo che la scheda non decide (tradizione, divinità) non la applica;
 * senza predicato conta finché la fonte è attiva (talento sotto livello, effetto acceso, oggetto «in uso»: per un oggetto senza il tratto invested è la spunta `worn`
 * del Gear, cioè in mano o indosso; Giant Catch Pole: «while wielding it»). Restano promemoria testuali, senza numeri da cambiare:
 * Quickened permanente dei talenti di fine carriera, Invisible, Immobilized, Persistent Damage (nessun tipo di danno né formula nelle condizioni della scheda).
 * Si registra da sola in conditionModifiers (nessuna importazione diretta: evita il ciclo con activeRules).
 */
import type { Character, WeaponRunes } from '../types/character';
import { PROPERTY_RUNES } from '../data/weaponRunes';
import { buildSheetFacts, evaluateSheetPredicate, getActiveRules } from './activeRules';
import { getMindWeapon, getMindWeaponRunes } from './mindSmithWeapon';
import { getConditionSlug, registerDerivedConditions } from './conditionModifiers';
import { getContentNameIt } from '../data/translations';
import { REMINDER_ONLY_CONDITIONS, isLastingConditionGrant } from './reminderConditions';
import { getEffectLibrary, effectNameIt } from '../data/effectLibrary';
import { isWarpedByRageActive } from './exemplarImmanence';

/** Conditions that change no number of the sheet: the rule stays a text reminder of the feat / item description (reminderConditions.ts) */
export { REMINDER_ONLY_CONDITIONS };

/** Valued conditions never go above this (Drained 4 / Stupefied 4 of the Axe of the Dwarven Lords is the highest in the data) */
const MAX_BADGE = 4;

export interface ItemGrantedCondition {
    id: string;
    value: number;
    /** English name of the feat / item / effect that grants it, and its Italian name when there is one */
    source: string;
    sourceIt?: string;
}

const cache = new WeakMap<object, ItemGrantedCondition[]>();
/** The resolver reads the sheet facts, and the facts read the derived conditions: while it runs, the facts see the stored conditions only */
let computing = false;

export function getItemGrantedConditions(character: Character): ItemGrantedCondition[] {
    const hit = cache.get(character);
    if (hit) return hit;
    if (computing) return [];
    computing = true;
    try {
        const out: ItemGrantedCondition[] = [];
        const rules = getActiveRules(character, ['GrantItem']).filter(r => typeof r.rule.uuid === 'string' && /Compendium\.pf2e\.conditionitems\.Item\./.test(r.rule.uuid));
        if (rules.length > 0) {
            const facts = buildSheetFacts(character);
            for (const { rule, source } of rules) {
                const id = getConditionSlug((rule.uuid as string).replace(/^.*Item\./, '').toLowerCase().replace(/\s+/g, '-'));
                // A lasting grant of an effect is already stored on the sheet when the effect is switched on (effectActivation.ts)
                if (REMINDER_ONLY_CONDITIONS.has(id) || (source.kind === 'effect' && isLastingConditionGrant(rule))) continue;
                if (rule.predicate !== undefined && evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
                // An item with no predicate (Giant Catch Pole: «while wielding it») counts only while it is in use: the Gear toggle `worn` (in hand or on the body)
                const noPredicate = rule.predicate === undefined || (Array.isArray(rule.predicate) && rule.predicate.length === 0);
                if (source.kind === 'item' && noPredicate && !(character.equipment ?? []).some(e => e.id === source.id && e.worn)) continue;
                const badge = (Array.isArray(rule.alterations) ? rule.alterations : []).find((a: unknown) => (a as { property?: string })?.property === 'badge-value') as { value?: unknown } | undefined;
                const value = typeof badge?.value === 'number' ? Math.min(MAX_BADGE, badge.value) : 1;
                const own = out.find(c => c.id === id);
                if (own) {
                    if (value > own.value) { own.value = value; own.source = source.name; own.sourceIt = italianName(source.kind, source.name); }
                    continue;
                }
                out.push({ id, value, source: source.name, sourceIt: italianName(source.kind, source.name) });
            }
        }
        addSanctifiedRuneConditions(character, out);
        cache.set(character, out);
        return out;
    } finally {
        computing = false;
    }
}

/** The trait a wielder must NOT have for each sanctified weapon rune */
const OPPOSED_TRAIT: Record<string, string> = { holy: 'unholy', unholy: 'holy' };

/**
 * Holy / unholy weapon runes (GM Core): «If you are unholy, you are enfeebled 2 while carrying or wielding this weapon» (and the other way round). A rune is not an item,
 * so no rule grants it: every carried entry with the rune etched counts, wielded or not, and so does the rune of the day on the Mind Smith's mind weapon. The trait
 * is the sheet's `self:trait:*` one, as for the Holy Chain.
 */
function addSanctifiedRuneConditions(character: Character, out: ItemGrantedCondition[]): void {
    const runed = (character.equipment ?? []).flatMap(entry => {
        if (entry.grantedInactive) return [];
        const custom = entry.customization?.customName;
        return ((entry.runes as WeaponRunes | undefined)?.propertyRunes ?? []).filter(rune => rune in OPPOSED_TRAIT)
            .map(rune => ({ rune, weapon: custom ?? entry.name, weaponIt: custom ?? getContentNameIt('equipment', entry.name) ?? entry.name }));
    });
    // The Mind Smith's mind weapon is not an inventory entry: carried like its Strikes, which are always on the sheet
    const mindRunes = (getMindWeaponRunes(character)?.propertyRunes ?? []).filter(rune => rune in OPPOSED_TRAIT);
    if (mindRunes.length > 0) {
        const { name, nameIt } = getMindWeapon(character)!;
        runed.push(...mindRunes.map(rune => ({ rune, weapon: name, weaponIt: nameIt ?? name })));
    }
    if (runed.length === 0) return;
    const traits = buildSheetFacts(character).ancestryTraits;
    const found = runed.find(({ rune }) => traits.has(OPPOSED_TRAIT[rune]));
    if (!found || out.some(c => c.id === 'enfeebled' && c.value >= 2)) return;
    const { name, nameIt } = PROPERTY_RUNES[found.rune];
    const granted = { id: 'enfeebled', value: 2, source: `${name} (${found.weapon})`, sourceIt: `${nameIt ?? name} (${found.weaponIt})` };
    const weaker = out.findIndex(c => c.id === 'enfeebled');
    if (weaker >= 0) out[weaker] = granted;
    else out.push(granted);
}

function italianName(kind: string, name: string): string | undefined {
    if (kind === 'effect') {
        const def = getEffectLibrary().find(e => e.name === name);
        return def ? effectNameIt(def) : undefined;
    }
    return getContentNameIt(kind === 'item' ? 'equipment' : 'feat', name);
}

registerDerivedConditions(c => getItemGrantedConditions(c));
// Enlarge (4th): use the condition itself for every Dex-based roll and DC.
registerDerivedConditions(c => c.exemplarIkons && isWarpedByRageActive(c)
    ? [{ id: 'clumsy', value: 1, source: 'Warped by Rage (Enlarge)', sourceIt: 'Distorto dalla Furia (Ingrandire)' }]
    : []);

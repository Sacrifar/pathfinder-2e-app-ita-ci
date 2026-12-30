/**
 * Alterazioni dell'armatura indossata date da un altro oggetto (lotto H2, L7): la Gonna Corazzata (Armored Skirt) e simili.
 * Sono `ItemAlteration` di tipo `armor` senza `itemId` sull'oggetto indossato: con una armatura base compatibile cambiano bonus alla CA,
 * penalità alle prove, limite di Destrezza, Forza richiesta, tratti e categoria (quindi anche la competenza usata).
 *
 * Si leggono dai dati dell'oggetto (non c'è un elenco scritto a mano) e si calcolano a OGNI lettura dall'armatura di catalogo:
 * niente viene salvato nell'inventario né in `armorClass`, quindi togliere la gonna ripristina tutto e un secondo ricalcolo non somma due volte.
 * Qui passa anche il Sigillo del Padre delle Forge (runa artefatto incisa sull'armatura portata): niente penalità, +1 CA se leggera o media.
 *
 * Foglia: importa solo il loader, `equippedDefense`, `grantedItemsActive` e `ruleValues` (gli stessi di `activeRules`, senza il suo ciclo di import).
 *
 * Il predicato è valutato qui, con i soli atomi che la regola usa: `item:equipped` (vero: l'oggetto è indossato, altrimenti non si arriva qui)
 * e `armor:base:<slug>` (l'armatura base dell'armatura portata). Un atomo sconosciuto rende la regola non applicata: nel dubbio non cambia numeri.
 */
import type { Character } from '../types/character';
import type { LoadedArmor } from '../data/pf2e-loader';
import { getArmor, getGear } from '../data/pf2e-loader';
import { getEquippedArmorEntry } from './equippedDefense';
import { isFortified } from '../data/armorRuneEffects';
import { activeEquipment } from './grantedItemsActive';
import { isItemActive } from './ruleValues';

type FoundryRule = Record<string, unknown>;

/** Le proprietà che la scheda legge su un'armatura (quelle della Gonna). */
const ARMOR_PROPERTIES = new Set(['ac-bonus', 'check-penalty', 'dex-cap', 'strength', 'traits', 'category']);

interface AlteringItem { id: string; traits: string[]; rules: FoundryRule[] }

let cachedGear: unknown;
let cachedItems: AlteringItem[] = [];

/** Gli oggetti del catalogo che alterano l'armatura portata (cache sull'identità dell'elenco: i dati non cambiano). */
function armorAlteringItems(): AlteringItem[] {
    const gear = getGear();
    if (cachedGear === gear) return cachedItems;
    cachedGear = gear;
    cachedItems = gear.flatMap((g): AlteringItem[] => {
        const rules = ((g.rules ?? []) as FoundryRule[]).filter(isWornArmorAlteration);
        return rules.length > 0 ? [{ id: g.id, traits: g.traits ?? [], rules }] : [];
    });
    return cachedItems;
}

/** `ItemAlteration` su un'armatura, senza `itemId`: riguarda l'armatura indossata e una proprietà che la scheda legge. */
export function isWornArmorAlteration(rule: FoundryRule): boolean {
    return rule.key === 'ItemAlteration' && rule.itemType === 'armor' && rule.itemId === undefined
        && typeof rule.property === 'string' && ARMOR_PROPERTIES.has(rule.property);
}

/** La regola è una di quelle che il lettore applica davvero (rilevatore dell'audit): di un oggetto di `getGear()` (gli unici letti), con la forma di `isWornArmorAlteration`. */
export function isWornArmorAlterationRead(rule: FoundryRule, itemName: string): boolean {
    return isWornArmorAlteration(rule) && getGear().some(g => g.name === itemName);
}

/** Predicato Foundry sui soli atomi noti. `undefined` = atomo non noto (la regola non si applica). */
function evalPredicate(predicate: unknown, baseItem: string | null | undefined): boolean | undefined {
    if (predicate === undefined || predicate === null) return true;
    if (Array.isArray(predicate)) {
        let unknown = false;
        for (const p of predicate) {
            const r = evalPredicate(p, baseItem);
            if (r === false) return false;
            if (r === undefined) unknown = true;
        }
        return unknown ? undefined : true;
    }
    if (typeof predicate === 'string') {
        if (predicate === 'item:equipped') return true;
        const m = /^armor:base:(.+)$/.exec(predicate);
        return m ? m[1] === baseItem : undefined;
    }
    if (typeof predicate === 'object') {
        const p = predicate as Record<string, unknown>;
        if (Array.isArray(p.or)) {
            const results = p.or.map(x => evalPredicate(x, baseItem));
            return results.includes(true) ? true : results.includes(undefined) ? undefined : false;
        }
        if (Array.isArray(p.and)) return evalPredicate(p.and, baseItem);
        if ('not' in p) {
            const r = evalPredicate(p.not, baseItem);
            return r === undefined ? undefined : !r;
        }
    }
    return undefined;
}

/** Le regole di alterazione degli oggetti indossati (e attivi) che valgono per l'armatura portata. */
function applicableRules(character: Character, armor: LoadedArmor): FoundryRule[] {
    const items = armorAlteringItems();
    if (items.length === 0 || !character.equipment?.length) return [];
    const out: FoundryRule[] = [];
    for (const entry of activeEquipment(character.equipment)) {
        const item = items.find(i => i.id === entry.id);
        if (!item || !isItemActive(entry, item.traits)) continue;
        for (const rule of item.rules) if (evalPredicate(rule.predicate, armor.baseItem) === true) out.push(rule);
    }
    return out;
}

function applyNumber(current: number, rule: FoundryRule): number {
    const value = typeof rule.value === 'number' ? rule.value : 0;
    switch (rule.mode) {
        case 'subtract': return current - value;
        case 'override': return value;
        case 'upgrade': return Math.max(current, value);
        case 'downgrade': return Math.min(current, value);
        case 'multiply': return current * value;
        default: return current + value;
    }
}

/**
 * L'armatura portata con le alterazioni degli oggetti indossati applicate (la stessa se non ce ne sono).
 * Dex cap 99 = nessun limite: resta tale. Il limite non scende sotto 0.
 */
export function applyWornArmorAlterations(character: Character, armor: LoadedArmor | undefined): LoadedArmor | undefined {
    // Idempotent: an armor that already carries the alterations (the Defense panel and the options modal hold the altered one) is returned as it is, never altered twice
    if (!armor || armor.id !== character.equippedArmor || armor.itemAlterationsApplied) return armor;
    const rules = applicableRules(character, armor);
    const runes = (getEquippedArmorEntry(character)?.runes as { propertyRunes?: string[] } | undefined)?.propertyRunes;
    const sealed = !!runes?.includes('forgefathersSeal');
    const fortified = isFortified(runes);
    if (rules.length === 0 && !sealed && !fortified) return armor;
    const next: LoadedArmor = { ...armor, traits: [...armor.traits], itemAlterationsApplied: true };
    for (const rule of rules) {
        switch (rule.property) {
            case 'ac-bonus': next.acBonus = applyNumber(next.acBonus, rule); break;
            case 'check-penalty': next.checkPenalty = applyNumber(next.checkPenalty, rule); break;
            case 'dex-cap': if (next.dexCap < 99) next.dexCap = Math.max(0, applyNumber(next.dexCap, rule)); break;
            case 'strength':
                if (next.strength != null) next.strength = Math.max(0, applyNumber(next.strength, rule));
                break;
            case 'traits': {
                const trait = String(rule.value);
                if (rule.mode === 'subtract') next.traits = next.traits.filter(t => t !== trait);
                else if (!next.traits.includes(trait)) next.traits.push(trait);
                break;
            }
            case 'category': if (typeof rule.value === 'string') next.category = rule.value as LoadedArmor['category']; break;
        }
    }
    // Fortification rune: «the Strength needed to reduce its penalties» +1; an armor with no penalty needs none
    if (fortified && next.strength != null && (next.checkPenalty || next.speedPenalty || next.strength > 0)) next.strength += 1;
    // Forgefather's Seal (artifact rune, GM Core): «You ignore the armor's check penalty and Speed penalty (if any); if the armor is light or medium, increase its item bonus to AC by 1»
    if (sealed) {
        next.checkPenalty = 0;
        next.speedPenalty = 0;
        if (next.category === 'light' || next.category === 'medium') next.acBonus += 1;
    }
    return next;
}

/** L'armatura indossata (dal catalogo) con le alterazioni degli oggetti. */
export function getAlteredWornArmor(character: Character): LoadedArmor | undefined {
    const armor = character.equippedArmor ? getArmor().find(a => a.id === character.equippedArmor) : undefined;
    return applyWornArmorAlterations(character, armor);
}

/** Di quanto gli oggetti indossati cambiano il bonus alla CA e il limite di Destrezza dell'armatura portata (0 se nessuna alterazione). */
export function getWornArmorAcDelta(character: Character): { acBonus: number; dexCap: number } {
    const armor = character.equippedArmor ? getArmor().find(a => a.id === character.equippedArmor) : undefined;
    const altered = applyWornArmorAlterations(character, armor);
    if (!armor || altered === armor) return { acBonus: 0, dexCap: 0 };
    return { acBonus: altered!.acBonus - armor.acBonus, dexCap: armor.dexCap >= 99 ? 0 : altered!.dexCap - armor.dexCap };
}

/**
 * Benefici sempre attivi dei cuori incantati (data/spellheartBenefits.ts) del personaggio: valgono solo col cuore applicato a un'armatura
 * indossata (parte «Armor») o a un'arma impugnata (parte «Weapon»), mai per il solo averlo in inventario.
 */
import type { Character, EquippedItem, WeaponRunes } from '../types/character';
import { getGear, type LoadedGear } from '../data/pf2e-loader';
import { getSpellheartBenefit, type SpellheartBenefit, type SpellheartNote } from '../data/spellheartBenefits';
import { itemKey } from './equipmentInstance';
import { activeEquipment } from './grantedItemsActive';
import { isArmorSuppressedByForm } from './armorSuppressionCore';
import { getAffix } from './spellheartAffix';
import { localizeSourceByKind } from './sourceNameLabel';

/** Il beneficio di questa copia del cuore, nel posto in cui è adesso */
function benefitOf(character: Character, entry: EquippedItem, name: string): SpellheartBenefit | undefined {
    if (!entry.affixedTo) return undefined;
    const { status, host } = getAffix(character, entry);
    if (status !== 'active' || !host) return undefined;
    // Forma di vapore: l'armatura indossata perde tutti i suoi effetti, anche quelli di ciò che porta applicato
    if (host.kind === 'armor') return isArmorSuppressedByForm(character) ? undefined : getSpellheartBenefit(name, 'armor');
    // Scudi e altri oggetti ospitano solo talismani, che non hanno questi benefici
    if (host.kind !== 'melee' && host.kind !== 'ranged') return undefined;
    return getSpellheartBenefit(name, 'weapon') ?? getSpellheartBenefit(name, host.kind);
}

/** I rule element che il cuore `entry` (oggetto `name`) dà alla scheda */
export function getSpellheartRules(character: Character, entry: EquippedItem, name: string): Array<Record<string, unknown>> {
    return benefitOf(character, entry, name)?.rules ?? [];
}

let gearCache: { list: LoadedGear[]; byId: Map<string, LoadedGear> } | undefined;
function gearName(id: string): string | undefined {
    const list = getGear();
    if (gearCache?.list !== list) gearCache = { list, byId: new Map(list.map(g => [g.id, g])) };
    return gearCache.byId.get(id)?.name;
}

/** Il cuore applicato all'arma di questo Colpo, se è impugnata, col suo beneficio */
function onWeapon(character: Character, weapon: { id: string; instanceId?: string }): Array<{ name: string; benefit: SpellheartBenefit }> {
    const key = itemKey(weapon as EquippedItem);
    return activeEquipment(character.equipment).flatMap(entry => {
        if (entry.affixedTo !== key) return [];
        const name = gearName(entry.id);
        const benefit = name ? benefitOf(character, entry, name) : undefined;
        return benefit ? [{ name: name!, benefit }] : [];
    });
}

/** Le rune dell'arma con quella data dal cuore (Piuma di Jyoti): non è incisa e non conta nel limite */
export function applySpellheartRunes(character: Character, weapon: { id: string; instanceId?: string }, runes: WeaponRunes | undefined): WeaponRunes | undefined {
    const added = onWeapon(character, weapon).flatMap(h => h.benefit.rune ?? []);
    const current = runes?.propertyRunes ?? [];
    // La runa superiore comprende quella base
    const missing = added.filter(rune => !current.includes(rune) && !current.includes(`${rune}Greater`));
    if (!missing.length) return runes;
    return { ...(runes ?? {}), propertyRunes: [...current.filter(r => !missing.includes(`${r}Greater`)), ...missing] } as WeaponRunes;
}

/** Le note sull'esito dei Colpi con quest'arma */
export function getSpellheartStrikeNotes(character: Character, weapon: { id: string; instanceId?: string }): Array<SpellheartNote & { source: string; sourceIt: string }> {
    return onWeapon(character, weapon).flatMap(h => (h.benefit.note ? [{ ...h.benefit.note, source: h.name, sourceIt: localizeSourceByKind('item', h.name, 'it') }] : []));
}

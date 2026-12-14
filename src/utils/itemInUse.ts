/**
 * Armi, armature e scudi che lanciano incantesimi: l'attivazione chiede l'oggetto in uso (GM Core, «Activating Items»; un oggetto
 * «held» si attiva impugnandolo). Gli stessi criteri dell'ospite di un cuore incantato (spellheartAffix.ts), più lo scudo imbracciato.
 */
import type { Character, EquippedItem } from '../types/character';
import { getArmor, getShields } from '../data/pf2e-loader';
import { itemKey } from './equipmentInstance';
import { getEquippedArmorEntry, getEquippedShieldEntry } from './equippedDefense';

type InUseCharacter = Pick<Character, 'equipment'> & Partial<Pick<Character, 'equippedArmor' | 'equippedArmorInstanceId' | 'equippedShield' | 'equippedShieldInstanceId'>>;

/** L'armatura indossata, lo scudo imbracciato, o un'arma impugnata e non riposta */
export function isItemInUse(character: InUseCharacter, entry: EquippedItem): boolean {
    const isCopy = (equipped: EquippedItem | undefined) => !!equipped && itemKey(equipped) === itemKey(entry);
    if (getShields().some(s => s.id === entry.id)) return isCopy(getEquippedShieldEntry(character as Character));
    if (getArmor().some(a => a.id === entry.id)) return isCopy(getEquippedArmorEntry(character as Character));
    return !!entry.wielded && !entry.containerId;
}

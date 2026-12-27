/**
 * L'azione «equipaggia» (contratto K7): «Aggiungi gratis» dai pannelli Difesa e Armi, con gli stessi comandi della scheda. Sta fuori da
 * `oggetti.ts` perché la esegue `banco/sessione.ts`, che `oggetti.ts` importa già attraverso gli strati.
 */
import { getArmor, getWeapons } from '../../data';
import { equipAndInvestArmor } from '../../components/desktop/InvestToggleLogic';
import type { Character } from '../../types';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { getEquippedArmorEntry } from '../../utils/equippedDefense';
import { isInactiveGrantedItem } from '../../utils/grantedItemsActive';
import { pickEquippableCopy, wieldActiveWeaponCopy } from '../../utils/grantedItemsLabels';
import { buildWeaponEquipmentItem, buyDefenseCopy } from '../../utils/sheetCharacterActions';

export type TipoOggetto = 'armatura' | 'arma';

function perNome<T extends { name: string }>(elenco: readonly T[], nome: string): T {
    const trovati = elenco.filter(x => x.name === nome);
    if (trovati.length !== 1) throw new Error('Oggetto ' + nome + ' trovato ' + trovati.length + ' volte');
    return trovati[0];
}

export function equipaggia(c: Character, tipo: TipoOggetto, nome: string): Character {
    if (tipo === 'arma') {
        // WeaponsPanel.handleGiveWeapon
        const arma = perNome(getWeapons(), nome);
        const equipment = wieldActiveWeaponCopy(c.equipment, arma.id, arma.hands as 1 | 2) ?? [...c.equipment ?? [], buildWeaponEquipmentItem(arma)];
        return salva({ ...c, equipment });
    }
    // EquipmentBrowser.handleGive: riusa una copia attiva (o l'armatura indossata senza voce), altrimenti ne aggiunge una gratis
    const armatura = perNome(getArmor(), nome);
    const copie = (c.equipment ?? []).filter(e => e.id === armatura.id);
    const riusa = copie.length ? copie.some(e => !isInactiveGrantedItem(e)) : c.equippedArmor === armatura.id;
    const aggiunta = riusa ? null : buyDefenseCopy(c, armatura, 'armor', false);
    // DefensePanel.handleBuyArmor e handleEquipArmor
    const chiave = aggiunta?.entryKey ?? pickEquippableCopy(c.equipment, armatura.id, getEquippedArmorEntry(c)).entryKey;
    return salva(equipAndInvestArmor(aggiunta?.character ?? c, armatura, chiave).character);
}

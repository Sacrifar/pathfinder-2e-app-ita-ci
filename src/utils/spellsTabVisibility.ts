/**
 * Quando la scheda mostra la linguetta «Incantesimi» (DIF-1, QA ondata 3 giro 2): un unico criterio per desktop e telefono.
 * Oltre agli incantesimi propri (`characterHasAnySpells`) contano gli oggetti che danno incantesimi, le cui righe stanno nella
 * sottoscheda «Innati» (`InnateSpellsTab`): bacchette, pergamene, oggetti investiti con incantesimi (`getItemSpellList`; gli oggetti
 * personalizzati hanno già righe innate, quindi passano da `characterHasAnySpells`),
 * bacchette rotte con un'azione (`getBrokenWandActions`) e bastoni (stesso test di `InnateSpellsTab`, `hasStaves`).
 * Vale con o senza Trick Magic Item: senza il talento le righe compaiono spente con il motivo.
 */
import type { Character } from '../types/character';
import { characterHasAnySpells } from './spellcastingInitializer';
import { getBrokenWandActions } from './itemGrantedSpellList';
import { getItemSpellList } from './spellListData';
import { getSpellByStoredId } from './spellSlug';
import { getUsableStaffDefinition } from './staves';
import { activeEquipment } from './grantedItemsActive';
import { hasRitualsTab } from './sheetTabs';

/** Il personaggio ha almeno un oggetto le cui righe compaiono in Incantesimi → Innati */
export function hasItemSpellContent(character: Character): boolean {
    if (activeEquipment(character.equipment).some(i => !i.custom && !!getUsableStaffDefinition(i))) return true;
    // Le stesse righe che il pannello mostra (`getItemSpellList`, con il risolutore del pannello): niente linguetta per un incantesimo che non si risolve
    if (getItemSpellList(character, getSpellByStoredId, []).length > 0) return true;
    return getBrokenWandActions(character).length > 0;
}

/**
 * Linguetta «Incantesimi». Sul telefono i riti stanno in Incantesimi → Rituali (non c'è la linguetta «Rituali» del desktop, FL-2),
 * quindi lì contano anche loro.
 */
export function showSpellsTab(character: Character, layout: 'desktop' | 'mobile'): boolean {
    if (characterHasAnySpells(character) || hasItemSpellContent(character)) return true;
    return layout === 'mobile' && hasRitualsTab(character);
}

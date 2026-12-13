/**
 * `readSheet` legge CD e attacco degli incantesimi da `getSpellcastingStats` (la funzione pura della scheda).
 * Il Guerriero non lancia incantesimi (il motore gli dà comunque un blocco `spellcasting` predefinito, Car addestrato):
 * gli si sostituisce a mano il blocco `spellcasting` e si controlla il numero letto
 * contro la formula delle regole (CD = 10 + car + competenza; attacco = car + competenza), scritta qui a mano.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import type { Character } from '../../types';
import { buildReference } from './buildReference';
import { readSheet } from './readSheet';
import fighter from './specs/fighter';

afterEach(() => { vi.restoreAllMocks(); });

describe('readSheet: incantesimi', () => {
    it('con spellcasting: CD e attacco da getSpellcastingStats (For +4 come caratteristica, livello 5, esperto)', () => {
        vi.spyOn(console, 'log').mockImplementation(() => undefined);
        const base = buildReference(fighter, 5);
        const character: Character = {
            ...base,
            spellcasting: {
                tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'str', proficiency: 'expert',
                spellSlots: {}, knownSpells: [],
            },
        };
        const spell = readSheet(character).spell;
        // For +4 al livello 5, esperto: competenza 5 + 4 = 9
        expect(spell).toMatchObject({ rank: 'E', ability: 'str', dc: 10 + 4 + 9, attack: 4 + 9 });
    });
});

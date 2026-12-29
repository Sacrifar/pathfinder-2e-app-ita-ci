import { describe, it, expect } from 'vitest';
import { getFeats, getSpells } from './pf2e-loader';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getSpellFlatDamageModifiers } from '../utils/spellFlatDamage';
import { getDisplayedSpellDamage } from '../utils/spellDisplayDamage';

const spell = (name: string) => getSpells().find(s => s.name === name)!;

// QA giro F, riga 14: Lay on Hands has no `damage` of its own in the data (only the overlays «Healing» and «Vs. Undead»), yet against undead it deals vitality damage
// (description: «Undead Creature: The target takes 1d6 vitality damage with a basic Fortitude save … Heightened (+1) … the damage to an undead target increases by 1d6»)
describe('incantesimi con il danno solo negli overlay (Lay on Hands, Touch of the Void)', () => {
    it('Lay on Hands: tiro di danno contro i non morti, 1d6 vitalità con TS base su Tempra', () => {
        const s = spell('Lay on Hands');
        expect(s.damage).toBe('1d6 vitality');
        expect(s.save).toBe('basic fortitude');
        expect(s.healingOnly).toBeUndefined();
    });

    it('cresce di 1d6 per rango: rango 1 = 1d6, rango 7 (Campione L14) = 7d6', () => {
        const s = spell('Lay on Hands');
        // i incantesimi di focalizzazione si potenziano da soli alla metà del livello (arrotondata per eccesso)
        expect(getDisplayedSpellDamage(s, 14)).toBe('7d6 vitality');
        expect(getDisplayedSpellDamage(s, 2)).toBe('1d6 vitality');
    });

    it('con Oath of the Slayer la spunta compare sul Lay on Hands reale (il suo contesto viene dall\'incantesimo caricato, non scritto a mano)', () => {
        const s = spell('Lay on Hands');
        const oath = getFeats().find(f => f.id === 'oath-of-the-slayer')!;
        const c = { ...createEmptyCharacter(), level: 7, feats: [{ featId: oath.id, level: 7, source: 'class', choices: [] }] } as unknown as Character;
        const mods = getSpellFlatDamageModifiers(c, { name: s.name, traits: s.traits, healingOnly: s.healingOnly, damage: s.damage }, 4);
        expect(mods.map(m => m.bonus)).toEqual([2]);
    });

    it('Touch of the Void: 1d6 vuoto contro i viventi, TS base su Tempra', () => {
        const s = spell('Touch of the Void');
        expect(s.damage).toBe('1d6 void');
        expect(s.save).toBe('basic fortitude');
    });

    it('un incantesimo con il danno proprio non cambia (Fireball)', () => {
        expect(spell('Fireball').damage).toBe('6d6 fire');
    });
});

import { describe, it, expect, beforeEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { setSituationToggle } from '../utils/situationalToggles';
import { getAppliedDamageDice } from '../utils/situationalEffects';

const cleric = classes.find(c => c.name === 'Cleric')!;
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
let base: Character;
const build = (extra: Partial<Character> = {}): Character => recalculateCharacter({ ...base, ...extra } as Character);
beforeEach(() => { base = { ...createEmptyCharacter(), classId: cleric.id, level: 14 } as Character; });

describe('talenti del Chierico con interruttore', () => {
    it('Shield of Faith: +1 stato alla CA solo con il toggle', () => {
        const off = build({ feats: [feat('Shield of Faith', 10)] });
        expect(off.buffs.some(b => b.selector === 'ac' && b.source?.includes('Shield of Faith'))).toBe(false);
        const on = build(setSituationToggle(off, 'self:effect:shield-of-faith', true));
        expect(on.buffs.find(b => b.selector === 'ac' && b.source?.includes('Shield of Faith'))?.bonus).toBe(1);
    });
    it("Raise Symbol: +2 circostanza ai tiri salvezza con il toggle", () => {
        const on = build(setSituationToggle(build({ feats: [feat('Raise Symbol', 4)] }), 'self:effect:raise-symbol', true));
        expect(on.buffs.some(b => b.type === 'circumstance' && b.bonus === 2 && b.source?.includes('Raise Symbol'))).toBe(true);
    });
    it("Deity's Protection: resistenza a tutto pari al rango (meta livello arrotondato)", () => {
        const off = build({ feats: [feat("Deity's Protection", 14)] });
        expect(off.resistances?.some(r => r.type === 'all-damage')).toBeFalsy();
        const on = build(setSituationToggle(off, 'self:effect:deitys-protection', true));
        expect(on.resistances?.find(r => r.type === 'all-damage')?.value).toBe(7);
    });
    it('Divine Weapon e Sanctify Armament aggiungono dadi di spirito solo con i toggle', () => {
        const c = build({ feats: [feat('Divine Weapon', 6), feat('Sanctify Armament', 8)] });
        expect(getAppliedDamageDice(c).length).toBe(0);
        const dw = build(setSituationToggle(c, 'self:effect:divine-weapon', true));
        expect(getAppliedDamageDice(dw)).toEqual([expect.objectContaining({ dice: '1d4', damageType: 'spirit' })]);
        const both = build(setSituationToggle(setSituationToggle(dw, 'self:effect:divine-weapon-opposed', true), 'self:effect:sanctify-armament', true));
        expect(getAppliedDamageDice(both).map(d => d.dice).sort()).toEqual(['1d4', '1d4', '2d6']);
    });
    it('Emblazon Energy: nessun dado di default sul personaggio (è l\'effetto di libreria sull\'oggetto emblemato, emblazonShield.test.ts)', () => {
        const c = build({ feats: [feat('Emblazon Energy', 8)] });
        expect(getAppliedDamageDice(c).length).toBe(0);
        // Un salvataggio vecchio con gli interruttori del talento: non fanno più niente (l'1d4 andava su tutti i Colpi, la regola lo dà solo all'arma emblemata)
        const old = build({ ...c, activeToggles: ['self:effect:emblazon-energy-fire', 'self:effect:emblazon-energy-domain'] });
        expect(getAppliedDamageDice(old)).toEqual([]);
    });
});

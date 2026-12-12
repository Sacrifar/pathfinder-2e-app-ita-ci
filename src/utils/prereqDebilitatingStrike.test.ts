import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { checkPrerequisites } from './prereqValidator';

/** QA-insieme F-2: i talenti che chiedono «Debilitating Strike» (azione concessa dal privilegio del Ladro) restano selezionabili. */
const classId = (name: string) => {
    const id = getClassIdByName(name);
    if (!id) throw new Error(`classe ${name} assente`);
    return id;
};
const rogue = (level: number, extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), level, classId: classId('Rogue'), ...extra,
});
const fighterWithRogueSecond = (level: number, on = true): Character => {
    const c = createEmptyCharacter();
    return {
        ...c, level, classId: classId('Fighter'), secondaryClassId: classId('Rogue'),
        variantRules: { ...c.variantRules, dualClass: on },
    };
};

const needsDebilitatingStrike = () => getFeats().filter(f =>
    (f.prerequisites ?? []).some(p => String(p).trim().toLowerCase() === 'debilitating strike'));

describe('F-2: prerequisito «Debilitating Strike»', () => {
    it('esistono talenti che lo chiedono', () => {
        expect(needsDebilitatingStrike().length).toBeGreaterThanOrEqual(5);
    });

    it('Ladro 12° (prima classe): nessun talento resta bloccato da «Debilitating Strike»', () => {
        const blocked = needsDebilitatingStrike()
            .filter(f => checkPrerequisites(f as never, rogue(12)).reasons.some(r => /debilitating strike/i.test(r)))
            .map(f => f.name);
        expect(blocked).toEqual([]);
    });

    it('Ladro 8° (prima del privilegio): «Debilitating Strike» manca', () => {
        const f = needsDebilitatingStrike()[0];
        expect(checkPrerequisites(f as never, rogue(8)).reasons.some(r => /debilitating strike/i.test(r))).toBe(true);
    });

    it('Guerriero con Ladro come seconda classe (Classe Doppia) 12°: il privilegio del Ladro conta', () => {
        const blocked = needsDebilitatingStrike()
            .filter(f => checkPrerequisites(f as never, fighterWithRogueSecond(12)).reasons.some(r => /debilitating strike/i.test(r)))
            .map(f => f.name);
        expect(blocked).toEqual([]);
    });

    it('Classe Doppia spenta: il Ladro come seconda classe non conta', () => {
        const f = needsDebilitatingStrike()[0];
        expect(checkPrerequisites(f as never, fighterWithRogueSecond(12, false)).reasons.some(r => /debilitating strike/i.test(r))).toBe(true);
    });

    it('Guerriero puro 12°: «Debilitating Strike» manca', () => {
        const fighter: Character = { ...createEmptyCharacter(), level: 12, classId: classId('Fighter') };
        const f = needsDebilitatingStrike()[0];
        expect(checkPrerequisites(f as never, fighter).reasons.some(r => /debilitating strike/i.test(r))).toBe(true);
    });
});

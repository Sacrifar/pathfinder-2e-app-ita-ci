import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { checkPrerequisites } from './prereqValidator';

/** VA6: i prerequisiti «avere il privilegio X» leggono il NOME della classe, non il suo _id Foundry. */
const feat = (prereq: string) => ({ id: 'x', name: 'X', level: 1, prerequisites: [prereq] }) as never;
const as = (className: string): Character => {
    const classId = getClassIdByName(className);
    if (!classId) throw new Error(`classe ${className} assente`);
    return { ...createEmptyCharacter(), level: 20, classId };
};

// [testo del prerequisito, classe che ha il privilegio, classe che non ce l'ha]
const CASES: Array<[string, string, string]> = [
    ['rage', 'Barbarian', 'Fighter'],
    ['sneak attack', 'Rogue', 'Fighter'],
    ['spellcasting', 'Wizard', 'Fighter'],
    ['spellcasting', 'Cleric', 'Barbarian'],
    ['spellcasting', 'Bard', 'Rogue'],
    ['spellcasting', 'Druid', 'Monk'],
    ['spellcasting', 'Sorcerer', 'Fighter'],
    ['spellcasting', 'Witch', 'Fighter'],
    ['spellcasting', 'Magus', 'Fighter'],
    ['spellcasting', 'Oracle', 'Fighter'],
    ['spellcasting', 'Psychic', 'Fighter'],
    ['spellcasting', 'Summoner', 'Fighter'],
    ['spellcasting', 'Animist', 'Fighter'],
    ['spellcasting', 'Necromancer', 'Fighter'],
    ['divine ally', 'Champion', 'Fighter'],
    ['wild shape', 'Druid', 'Fighter'],
    ['flurry of blows', 'Monk', 'Fighter'],
    ['hunting prey', 'Ranger', 'Fighter'],
    ['panache', 'Swashbuckler', 'Fighter'],
];

describe('VA6: privilegi di classe nei prerequisiti (classe per nome)', () => {
    it.each(CASES)('«%s»: soddisfatto per %s', (prereq, withIt) => {
        expect(checkPrerequisites(feat(prereq), as(withIt)).met).toBe(true);
    });
    it.each(CASES)('«%s»: non soddisfatto per chi non ha il privilegio (%s ha, %s no)', (prereq, _with, without) => {
        expect(checkPrerequisites(feat(prereq), as(without)).met).toBe(false);
    });
    // Talenti veri: il testo che chiede più del solo privilegio non blocca e non sblocca, resta un avviso (utente 2026-11-08)
    it.each([
        ['Discordant Voice', 'Barbarian', 'courageous anthem'],
        ['Analyze Weakness', 'Rogue', 'sneak attack 2d6'],
        ['Scouring Rage', 'Barbarian', 'an instinct that allows you to change your additional damage from Rage to a different damage type'],
        ['Tupilaq Carver', 'Wizard', 'You have a spellcasting class feature with the divine or primal tradition'],
        ['Bloodrager Dedication', 'Wizard', 'Bloodrager'],
    ])('%s per %s: soddisfatto con avviso, mai «Requires <privilegio>»', (name, cls, warning) => {
        const f = getFeats().find(x => x.name === name)!;
        const r = checkPrerequisites(f as never, as(cls));
        expect(r.met).toBe(true);
        expect(r.warnings).toContain(warning);
        expect(r.reasons).toEqual([]);
    });
    it("Guard's Fury: «can't» (anche con l'apostrofo tipografico) non produce «Requires rage»", () => {
        const f = getFeats().find(x => x.name === "Guard's Fury")!;
        const r = checkPrerequisites(f as never, as('Barbarian'));
        expect(r.reasons).toEqual(['Requires Ulfen Guard Dedication']);
        expect(r.warnings).toContain("you can't already use the Rage action");
        const typographic = checkPrerequisites(feat('you can’t already use the Rage action'), as('Wizard'));
        expect(typographic.met).toBe(true);
        expect(typographic.warnings).toHaveLength(1);
    });
    it('talenti veri sbloccati dal privilegio: Adapted Cantrip (Mago), Stunning Blows (Monaco), Sly Striker (Ladro)', () => {
        for (const [name, cls] of [['Adapted Cantrip', 'Wizard'], ['Stunning Blows', 'Monk'], ['Sly Striker', 'Rogue']]) {
            const f = getFeats().find(x => x.name === name)!;
            expect(checkPrerequisites(f as never, as(cls))).toEqual({ met: true, reasons: [] });
        }
    });
    it('«you have a spellcasting class feature»: un Mago sì, un Guerriero senza Dedizione no', () => {
        const p = 'you have a spellcasting class feature';
        expect(checkPrerequisites(feat(p), as('Wizard')).met).toBe(true);
        expect(checkPrerequisites(feat(p), as('Fighter')).met).toBe(false);
    });
});

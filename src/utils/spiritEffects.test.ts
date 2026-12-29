/**
 * Incantesimi spirituali mantenuti: carte della libreria, PF del Guardiano (50 al 5° grado, +20 ogni +2), righe promemoria in
 * iniziativa senza buff; la carta si chiude con lo scontro e con il riposo come le altre mantenute.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type ActiveEffect, type Character } from '../types/character';
import { effectNameIt, getEffectByName } from '../data/effectLibrary';
import { activateLibraryEffect, endEncounterEffects, endTimedEffectsOnRest } from './compositionDuration';
import { setSpiritHp, spiritHitPoints, getSpiritRows } from './spiritEffects';
import { getSessionMinions } from './sessionMinions';

const names = ['Spiritual Armament', 'Spiritual Guardian', 'Spiritual Weapon'] as const;
const def = (name: string) => getEffectByName(name)!;
const card = (name: string, patch: Partial<ActiveEffect> = {}): ActiveEffect => ({ id: `i-${name}`, effectId: def(name).id, ...patch });
const withCards = (...cards: ActiveEffect[]): Character => cards.reduce(activateLibraryEffect, { ...createEmptyCharacter(), name: 'Vera', level: 11 });

describe('incantesimi spirituali', () => {
    it('stanno nella libreria come mantenuti, con la fonte e il nome italiano', () => {
        for (const name of names) {
            expect(def(name), name).toBeDefined();
            expect(def(name).sustained).toBe(true);
            expect(def(name).sources).toEqual([{ kind: 'spell', name }]);
            expect(def(name).noteKeys).toHaveLength(1);
        }
        expect(names.map(name => effectNameIt(def(name)))).toEqual(['Armamento Spirituale', 'Guardiano Spirituale', 'Arma Spirituale']);
    });

    it('PF del Guardiano: 50 al 5° grado, +20 ogni due gradi; gli altri non ne hanno', () => {
        const guardian = def('Spiritual Guardian');
        expect(guardian.rankable).toBe(true);
        expect([5, 6, 7, 9].map(rank => spiritHitPoints(guardian, { rank })!.max)).toEqual([50, 50, 70, 90]);
        expect(spiritHitPoints(def('Spiritual Armament'), {})).toBeUndefined();
        expect(spiritHitPoints(def('Spiritual Weapon'), {})).toBeUndefined();
    });

    it('i PF si tolgono tra 0 e il massimo e restano dopo il salvataggio', () => {
        const start = withCards(card('Spiritual Guardian', { rank: 7 }));
        const id = 'i-Spiritual Guardian';
        const hurt = setSpiritHp(start, id, 60);
        expect(hurt.activeEffects![0].hp).toBe(60);
        expect(setSpiritHp(hurt, id, -5).activeEffects![0].hp).toBe(0);
        expect(setSpiritHp(hurt, id, 999).activeEffects![0].hp).toBe(70);
        expect(setSpiritHp(start, id, 70)).toBe(start);
        expect(migrateCharacter(structuredClone(hurt)).activeEffects![0].hp).toBe(60);
    });

    it('una riga promemoria per carta: PF solo per il Guardiano', () => {
        const character = withCards(card('Spiritual Guardian', { hp: 30 }), card('Spiritual Armament'));
        expect(getSpiritRows(character)).toMatchObject([
            { kind: 'spirit', type: 'Spiritual Guardian', typeIt: 'Guardiano Spirituale', hp: 30, maxHp: 50 },
            { kind: 'spirit', type: 'Spiritual Armament', typeIt: 'Armamento Spirituale' },
        ]);
        const published = getSessionMinions(character);
        expect(published.map(row => row.kind)).toEqual(['spirit', 'spirit']);
        expect(published[1]).not.toHaveProperty('hp');
    });

    it('si chiudono con lo scontro in cui sono stati accesi e con il riposo', () => {
        const lit = withCards(card('Spiritual Guardian'), card('Spiritual Weapon'));
        expect(lit.activeEffects).toHaveLength(2);
        const seen: Character = { ...lit, activeEffects: lit.activeEffects!.map(effect => ({ ...effect, seenTurn: true })) };
        expect(endEncounterEffects(seen).activeEffects).toEqual([]);
        expect(endTimedEffectsOnRest(lit).activeEffects).toEqual([]);
    });
});

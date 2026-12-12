/**
 * Fixture QA del lotto «innati, ottavo giro» (docs/report/fix-innati-8.md): i talenti d'iniziativa del settimo giro che non avevano ancora una fixture.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { listOptionalRollModifiers } from '../situationalEffects';
import { initiative } from './qaFixturesInnati7';

export const QA_SPECS_INNATI8: QaSpec[] = [
    {
        file: 'I8a-androide-allerta-L4', no: 947, name: 'Androide Allerta QA L4', cls: 'Fighter', level: 4, ancestry: 'Android',
        note: 'Iniziativa: +2 di circostanza sempre con la Percezione (Allarme di Prossimità), senza spunte',
        feats: [{ feat: 'Proximity Alert', level: 1, slot: 'ancestry' }],
        effective: ['Proximity Alert'],
        check: c => {
            // Guerriero 4°: Percezione da esperto (4 + 4) + Saggezza 12 (+1) = 9, +2 di Allerta di Prossimità; Furtività senza addestramento = Destrezza 14 (+2)
            expect([initiative(c, 'perception'), initiative(c, 'stealth')]).toEqual([11, 2]);
            expect(listOptionalRollModifiers(c).filter(m => m.source === 'Proximity Alert')).toEqual([]);
        },
    },
    {
        file: 'I8b-elfo-istinti-L5', no: 948, name: 'Elfo Istinti QA L5', cls: 'Fighter', level: 5, ancestry: 'Elf',
        note: 'Iniziativa: +2 di circostanza sempre con la Percezione (Istinti Elfici), senza spunte',
        feats: [{ feat: 'Elven Instincts', level: 5, slot: 'ancestry' }],
        effective: ['Elven Instincts'],
        check: c => {
            // Guerriero 5°: esperto (5 + 4) + Saggezza 14 (+2) = 11, +2 di Istinti Elfici; Furtività = Destrezza 16 (+3)
            expect([initiative(c, 'perception'), initiative(c, 'stealth')]).toEqual([13, 3]);
            expect(listOptionalRollModifiers(c).filter(m => m.source === 'Elven Instincts')).toEqual([]);
        },
    },
    {
        file: 'I8c-leshy-sentinella-L4', no: 949, name: 'Leshy Sentinella QA L4', cls: 'Fighter', level: 4, ancestry: 'Leshy',
        note: 'Iniziativa senza spunte: +1 con Inganno (Innocuamente Carino), +2 con la Percezione (Occhio di Ozem), niente con Furtività',
        feats: [
            { feat: 'Harmlessly Cute', level: 1, slot: 'ancestry' },
            { feat: 'Lastwall Sentry Dedication', level: 2 },
            { feat: 'Eye of Ozem', level: 4 },
        ],
        effective: ['Harmlessly Cute', 'Lastwall Sentry Dedication', 'Eye of Ozem'],
        check: c => {
            // Guerriero 4°: Percezione 4 + 4 + Saggezza 14 (+2) = 10, +2; Inganno senza addestramento = Carisma 10, +1; Furtività = Destrezza 12 (+1)
            expect([initiative(c, 'perception'), initiative(c, 'deception'), initiative(c, 'stealth')]).toEqual([12, 1, 1]);
            expect(listOptionalRollModifiers(c).filter(m => ['Harmlessly Cute', 'Eye of Ozem'].includes(m.source))).toEqual([]);
        },
    },
    {
        file: 'I8d-gladiatore-opera-L12', no: 950, name: 'Gladiatore Opera QA L12', cls: 'Fighter', level: 12, background: 'Gladiator',
        note: 'Avventuriero Operistico: +3 spuntabile sull\'iniziativa solo con Acrobazia, Intimidire o Intrattenere (palco, arena o folla)',
        feats: [
            // Impressive Performance, il prerequisito della dedica, lo dà il background Gladiator
            { feat: 'Gladiator Dedication', level: 4 },
            { feat: 'Operatic Adventurer', level: 12, slot: 'skill' },
        ],
        effective: ['Gladiator Dedication', 'Operatic Adventurer'],
        check: c => {
            const ticks = listOptionalRollModifiers(c).filter(m => m.source === 'Operatic Adventurer');
            expect(ticks.map(m => [m.bonus, m.conditions])).toEqual([[3, ['terrain:arena', 'terrain:stage', 'terrain:crowd']]]);
            const gain = (stat: string) => initiative(c, stat, 'Operatic Adventurer') - initiative(c, stat);
            expect(['performance', 'acrobatics', 'intimidation', 'perception', 'stealth'].map(gain)).toEqual([3, 3, 3, 0, 0]);
            // Guerriero 12°: Intrattenere da maestro per il talento (12 + 6) + Carisma 10 = 18; Percezione da maestro (12 + 6) + Saggezza 16 (+3) = 21
            expect([initiative(c, 'performance'), initiative(c, 'perception')]).toEqual([18, 21]);
        },
    },
];

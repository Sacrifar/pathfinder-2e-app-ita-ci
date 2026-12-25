/**
 * Scheda QA della Riserva di Focalizzazione della Strega (un Punto per maleficio di focalizzazione, al massimo 3): senza Lezioni né
 * Cackle, così il QA li sceglie dalla UI. Si genera con `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts`.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';

export const QA_SPECS_STREGA: QaSpec[] = [
    {
        file: 'STR1-strega-riserva-L12', no: 714, name: 'QA Strega Riserva L12', cls: 'Witch', level: 12, classKey: 'int',
        boosts: ['int', 'dex', 'con', 'wis'], specialization: 'faiths-flamekeeper',
        check: c => expect(c.spellcasting!.focusPool).toEqual({ current: 1, max: 1 }),
        note: 'Strega 12° senza talenti: Riserva 1/1. Scegliendo Lezione di Base (Lezione della Vita) diventa 2/2, con anche Risata Sguaiata (Cackle) 3/3',
    },
];

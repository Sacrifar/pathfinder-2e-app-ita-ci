/**
 * Scheda QA del Taumaturgo con implemento Tomo: le due abilità temporanee si scelgono nel Riposo lungo.
 * Si genera con `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts`.
 */
import { expect } from 'vitest';
import { getThaumaturgeImplements } from '../thaumaturgeImplement';
import type { QaSpec } from './qaFixtureBuilder';

export const QA_SPECS_TOMO: QaSpec[] = [
    {
        file: 'TOM1-taumaturgo-tomo-L5', no: 790, name: 'QA Taumaturgo Tomo', cls: 'Thaumaturge', level: 5, classKey: 'cha',
        boosts: ['cha', 'str', 'con', 'wis'],
        // False Medium: Conoscenza «Fortune-Telling», col trattino
        background: 'False Medium',
        specialization: 'MyN1cQgE0HsLF20e', // Tome
        check: c => {
            expect(getThaumaturgeImplements(c)).toEqual(['tome']);
            expect(c.skills.map(s => s.name)).toEqual(expect.arrayContaining(['Athletics', 'Esoteric Lore', 'Fortune-Telling Lore']));
        },
        note: 'Tomo: Riposo → Riposo lungo, due abilità temporanee con nomi italiani (anche Conoscenze)',
    },
];

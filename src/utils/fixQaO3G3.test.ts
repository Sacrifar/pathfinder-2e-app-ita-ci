// Fix del QA ondata 3 giro 3 (docs/report/fix-qa-o3-g3.md)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { migrateCharacter } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { buildLevelSections } from '../components/desktop/levelSections';
import { getClasses } from '../data/pf2e-loader';
import { it as itDict } from '../i18n/it';

const read = (path: string) => JSON.parse(readFileSync(join(process.cwd(), path), 'utf8'));

// Guardia, mai rossa: la carta c'era già; il QA la cercava con le maiuscole su `innerText`, mentre il CSS la mostra in maiuscolo
describe('F2-5 FL-1: carta del dardo dell\'Ostilli nel piano dei livelli', () => {
    for (const file of ['O3S2-guerriero-ostilli-L8', 'Q20b-surki-ostilli-L6']) {
        it(`${file}: al 2° livello c'è la carta «Sputare la Magia Ambientale»`, () => {
            const c = recalculateCharacter(migrateCharacter(read(`scripts/qa/fixtures/${file}.json`)));
            const selectedClass = getClasses().find(k => k.id === c.classId);
            const sections = buildLevelSections({
                character: c, t: (key: string) => (itDict as Record<string, string>)[key] ?? key, language: 'it',
                getName: (e: { name: string; nameIt?: string }) => e.nameIt || e.name, choiceSummary: () => '',
                ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
                selectedAncestry: undefined, selectedBackground: undefined, selectedClass: selectedClass as never,
                onOpenSelection: () => {}, openChoiceModal: () => {},
            });
            const rows = sections.flatMap(s => s.choices.map(ch => ({ level: s.level, ...ch })));
            const spit = rows.filter(r => /Sputare la Magia Ambientale/.test(r.label));
            expect(spit.map(r => r.level)).toEqual([2]);
        });
    }
});

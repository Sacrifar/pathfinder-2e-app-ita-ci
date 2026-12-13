/**
 * Fixture QA degli incantesimi distintivi di Oracolo e Psichico (docs/report/fix-firme-oracolo-psichico.md).
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { qaSpellId } from './qaFixtureBuilder';
import { getSignatureSpellBreakdown } from '../spellHeightening';

const REPERTOIRE = ['Heal', 'Bless', 'See the Unseen', 'Silence', 'Heroism'];
const oracle = { cls: 'Oracle', level: 5, classKey: 'cha', boosts: ['cha', 'dex', 'con', 'wis'], spells: { known: REPERTOIRE } } as const;

export const QA_SPECS_J: QaSpec[] = [
    {
        ...oracle, boosts: [...oracle.boosts], spells: { known: REPERTOIRE }, file: 'FD1-oracolo-distintivi-L5', no: 662, name: 'Oracolo Distintivi QA L5',
        note: 'Incantesimi distintivi: Oracolo L5 con cinque incantesimi in repertorio (ranghi 1, 2, 3) e nessuno scelto: il limite e\' 3',
        check: c => {
            expect(getSignatureSpellBreakdown(c)).toEqual({ base: 3, extra: 0, total: 3 });
            expect(c.spellcasting?.signatureSpells ?? []).toEqual([]);
        },
    },
    {
        ...oracle, boosts: [...oracle.boosts], spells: { known: REPERTOIRE }, file: 'FD2-oracolo-distintivi-salvati-L5', no: 663, name: 'Oracolo Distintivi Salvati QA L5',
        note: 'Scheda salvata col vecchio limite: cinque incantesimi distintivi su 3; restano tutti e si possono togliere',
        patch: c => ({ spellcasting: { ...c.spellcasting!, signatureSpells: REPERTOIRE.map(qaSpellId) } }),
        check: c => {
            expect(getSignatureSpellBreakdown(c).total).toBe(3);
            expect(c.spellcasting?.signatureSpells).toEqual(REPERTOIRE.map(qaSpellId));
        },
    },
];

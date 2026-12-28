/** Una condizione sui Punti Ferita dice la sua soglia: senza, le due righe di Ravening's Desperation (sotto il 50% e sotto il 25%) si leggono identiche. */
import { describe, it, expect } from 'vitest';
import { collectRollAtoms } from './rollAtomTree';
import { predicateConditions } from './weaponOwnRules';
import { formatRollAtom } from './rollAtomLabel';
import { it as itDictionary } from '../i18n/it';
import { en as enDictionary } from '../i18n/en';
import { getFeats } from '../data/pf2e-loader';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { listOptionalRollModifiers } from './situationalEffects';

const label = (atom: string, language: 'it' | 'en') =>
    formatRollAtom(atom, { language, t: key => (language === 'it' ? itDictionary : enDictionary)[key as keyof typeof itDictionary] ?? key });

describe('soglie dei Punti Ferita nelle condizioni', () => {
    const rules = getFeats().find(f => f.name === "Ravening's Desperation")!.rules as Array<{ predicate?: unknown }>;
    const thresholds = rules.map(r => r.predicate).filter(p => JSON.stringify(p).includes('hp-percent'));

    it("Ravening's Desperation: le due righe hanno testi diversi, nelle due lingue e nei due lettori", () => {
        expect(thresholds).toHaveLength(2);
        for (const read of [collectRollAtoms, predicateConditions]) {
            const atoms = thresholds.map(p => read(p).find(a => a.startsWith('hp-percent'))!);
            expect(atoms).toEqual(['hp-percent:lt:50', 'hp-percent:lt:25']);
            expect(atoms.map(a => label(a, 'it'))).toEqual(['Punti Ferita sotto il 50%', 'Punti Ferita sotto il 25%']);
            expect(atoms.map(a => label(a, 'en'))).toEqual(['Hit Points below 50%', 'Hit Points below 25%']);
        }
    });

    it("nella finestra di tiro, a PF massimi ignoti, le spunte +1 e +2 di Ravening's Desperation dicono le loro soglie", () => {
        const feat = getFeats().find(f => f.name === "Ravening's Desperation")!;
        const sheet = recalculateCharacter({ ...createEmptyCharacter(), level: 5, feats: [{ featId: feat.rawId || feat.id, level: 2, source: 'skill' }] } as Character);
        const ticks = listOptionalRollModifiers({ ...sheet, hitPoints: { ...sheet.hitPoints, max: 0, current: 0 } })
            .filter(m => m.source === "Ravening's Desperation");
        expect(ticks.map(t => [t.bonus, t.conditions])).toEqual([
            [1, ['hp-percent:lt:50']],
            [2, ['hp-percent:lt:50', 'hp-percent:lt:25']],
        ]);
    });

    it('«o meno» e «sotto» restano distinti, e la soglia minima si legge', () => {
        expect(label(collectRollAtoms({ lte: ['hp-percent', 50] })[0], 'it')).toBe('Punti Ferita al 50% o meno');
        expect(label(collectRollAtoms({ lte: ['hp-percent', 50] })[0], 'en')).toBe('Hit Points at 50% or lower');
        expect(label(collectRollAtoms({ gte: ['hp-percent', 25] })[0], 'it')).toBe('Punti Ferita almeno al 25%');
        expect(label(collectRollAtoms({ gte: ['hp-percent', 25] })[0], 'en')).toBe('Hit Points at 25% or higher');
    });
});

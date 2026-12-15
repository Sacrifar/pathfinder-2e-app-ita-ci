/** SR24: le forme di Cambiare Forma (Creatura Mutaforma) nelle «Opzioni dei talenti» sono in italiano; i valori salvati restano animal / hybrid. */
import { describe, it, expect } from 'vitest';
import { getFeats } from '../data/pf2e-loader';
import { getRollOptionPicks } from './featDailyPicks';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';

const rulesOf = (name: string) => {
    const f = getFeats().find(x => x.name === name) as unknown as { rules?: unknown; system?: { rules?: unknown } };
    return f.rules ?? f.system?.rules;
};
// Stessa risoluzione di SituationalEffectsPanel: chiave situational.pickOption.<valore>, altrimenti il valore con l'iniziale maiuscola
const label = (dict: Record<string, string>, o: string) => dict[`situational.pickOption.${o}`] ?? o.charAt(0).toUpperCase() + o.slice(1);

describe('Creatura Mutaforma: forme di Cambiare Forma', () => {
    it('Werecreature Dedication offre animal e hybrid, mostrati «Animale» e «Ibrida» in italiano', () => {
        const pick = getRollOptionPicks(rulesOf('Werecreature Dedication'), 20).find(p => p.flag === 'changeShape');
        expect(pick?.options.sort()).toEqual(['animal', 'hybrid']);
        const itLabels = pick!.options.map(o => label(itDict as Record<string, string>, o));
        expect(itLabels.sort()).toEqual(['Animale', 'Ibrida']);
        expect(itLabels).not.toContain('Hybrid');
        expect(itLabels).not.toContain('Animal');
    });

    it('Hybrid Shape ha solo hybrid; in inglese le etichette restano Animal / Hybrid', () => {
        const pick = getRollOptionPicks(rulesOf('Hybrid Shape'), 20).find(p => p.flag === 'changeShape');
        expect(pick?.options).toEqual(['hybrid']);
        expect(label(itDict as Record<string, string>, 'hybrid')).toBe('Ibrida');
        expect(label(enDict as Record<string, string>, 'hybrid')).toBe('Hybrid');
        expect(label(enDict as Record<string, string>, 'animal')).toBe('Animal');
    });
});

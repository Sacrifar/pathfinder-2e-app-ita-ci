import { describe, expect, it } from 'vitest';
import type { CharacterFeat } from '../types';
import { makeDetailKey, resolveDetailFeat } from './featDetailKey';

const assurance = (choice: string, extra: Partial<CharacterFeat> = {}): CharacterFeat => ({ featId: 'assurance', level: 2, source: 'skill', choices: [choice], ...extra });
const key = makeDetailKey;

describe('resolveDetailFeat (basse L-c)', () => {
    const athletics = assurance('Athletics');
    const stealth = assurance('Stealth');

    it('stesso indice e stessa voce: la voce all\'indice', () => {
        const feats = [athletics, stealth];
        expect(resolveDetailFeat(feats, key(stealth, 1))).toBe(stealth);
    });

    it('indici spostati: ritrova la seconda copia (Furtività) dalle scelte, non la prima', () => {
        const feats = [{ featId: 'x', level: 1, source: 'class' } as CharacterFeat, stealth, athletics];
        expect(resolveDetailFeat(feats, key(stealth, 1))).toBe(stealth);
        expect(resolveDetailFeat([athletics, { ...stealth }], key(stealth, 5))).toEqual(stealth);
    });


    it('copie distinte per livello, fonte o slot non si confondono', () => {
        const high = assurance('Athletics', { level: 7 });
        const archetype = assurance('Athletics', { slotType: 'archetype' });
        expect(resolveDetailFeat([athletics, high], key(high, 0))).toBe(high);
        expect(resolveDetailFeat([archetype, athletics], key(athletics, 0))).toBe(athletics);
    });

    it('voce sparita o con scelte cambiate: null (il dettaglio si chiude), mai un\'altra copia dello stesso talento', () => {
        expect(resolveDetailFeat([athletics], key(stealth, 1))).toBeNull();
        expect(resolveDetailFeat([stealth], key(athletics, 0))).toBeNull();
        expect(resolveDetailFeat([athletics, assurance('Acrobatics')], key(stealth, 1))).toBeNull();
        expect(resolveDetailFeat([], key(stealth, 0))).toBeNull();
    });
});

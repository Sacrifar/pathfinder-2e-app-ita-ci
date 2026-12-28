import { describe, expect, it } from 'vitest';
import { FOUNDRY_SPEC_DESCRIPTIONS_IT } from './classSpecializationDescriptionsIt';

/** QA n257 R2: nei testi delle sei menti coscienti i nomi di incantesimo sono maiuscoli. */
describe('mente cosciente: nomi di incantesimo maiuscoli', () => {
    const testi = Object.entries(FOUNDRY_SPEC_DESCRIPTIONS_IT).filter(([k]) => k.startsWith('Psychic/The '));
    // «scudo», «guida» e «messaggio» sono anche parole comuni: si controllano solo nelle forme che nominano l'incantesimo
    const MINUSCOLI = /\b(mano telecinetica|proiettil[ei] telecinetic[oi]|schermo vettoriale|individuazione del magico|morso gelido|palla di fuoco|accensione|stordimento|parvenza|dardo di fase|passo deformante|tunnel tesseratto)\b|(di|a|incantesimo) guida\b|(lanci|lanciare|incantesimo|tuo) (scudo|messaggio)\b|del messaggio\b/g;

    it('le sei menti non hanno nomi minuscoli', () => {
        expect(testi).toHaveLength(6);
        for (const [chiave, testo] of testi) {
            expect(testo.match(MINUSCOLI) ?? [], chiave).toEqual([]);
        }
    });
});

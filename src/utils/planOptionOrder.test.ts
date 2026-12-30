import { describe, expect, it } from 'vitest';
import { inShownOrder, recordEnglishNames } from './planOptionOrder';
import type { PlanChoice } from './planChoiceTypes';

const menu = (pairs: Array<[english: string, italian: string]>) => inShownOrder(
    pairs.map(([en, label]) => ({ value: en, label })), pairs.map(([en]) => en), 'it').map(o => o.label);

describe('ordine dei menu delle scelte', () => {
    it('«No Escape» e «No Cause for Alarm» sono nomi come gli altri', () => {
        expect(menu([['Battle Cry', 'Urlo di Battaglia'], ['No Cause for Alarm', 'Niente Paura'], ['No Escape', 'Senza Scampo']]))
            .toEqual(['Niente Paura', 'Senza Scampo', 'Urlo di Battaglia']);
    });

    it.each(['None', 'No Adjustment'])('«%s» chiude l\'elenco e non conta fra i nomi', none => {
        expect(menu([['Athletics', 'Atletica'], ['Crafting', 'Artigianato'], ['Medicine', 'Medicina'], [none, 'Nessuna']]))
            .toEqual(['Artigianato', 'Atletica', 'Medicina', 'Nessuna']);
        // Due nomi soli: l'elenco resta com'è
        expect(menu([['Holy', 'Sacro'], ['Unholy', 'Sacrilego'], [none, 'Nessuna']])).toEqual(['Sacro', 'Sacrilego', 'Nessuna']);
    });

    it('con `dataOrder` le caselle restano nell\'ordine dei dati', () => {
        const slot = { value: '', options: ['Zeta', 'Alpha', 'Beta'].map(value => ({ value, label: value })) } as unknown as PlanChoice;
        const sorted = { value: '', options: [['a', 'Zaino'], ['b', 'Ascia'], ['c', 'Borsa']].map(([value, label]) => ({ value, label })) } as unknown as PlanChoice;
        const { order } = recordEnglishNames({ language: 'it', t: key => key, getName: e => e.name, dataOrder: true });
        expect(order([slot, sorted])).toEqual([slot, sorted]);
    });

    it('il produttore può conservare una sequenza alfabetica per caso in inglese', () => {
        const { order } = recordEnglishNames({ language: 'it', t: key => key, getName: e => e.name });
        const slot: PlanChoice = {
            id: 'test', parentId: 'class', label: '', prompt: '', level: 1, select: c => c,
            preserveOptionOrder: true, value: 'b',
            options: [{ value: 'a', label: 'Zaino' }, { value: 'b', label: 'Ascia' }, { value: 'c', label: 'Borsa' }],
        };
        expect(order([slot])[0].options.map(o => o.value)).toEqual(['a', 'b', 'c']);
    });

    it('un valore vuoto o «Label» non fa cadere il menu', () => {
        const { order } = recordEnglishNames({ language: 'it', t: key => key, getName: e => e.name });
        const slot = { value: '', options: ['', 'Label', 'Name'].map(value => ({ value, label: value })) } as unknown as PlanChoice;
        expect(() => order([slot])).not.toThrow();
    });
});

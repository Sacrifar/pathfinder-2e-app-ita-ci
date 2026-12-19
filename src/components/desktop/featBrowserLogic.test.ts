import { describe, expect, it } from 'vitest';
import { offeredLevels, ownedFeatSlotLevel, pickerTitleLevel, resolveLevelFilter } from './featBrowserLogic';

type Kind = 'base' | 'archetype' | 'dedication';
const feat = (level: number, kind: Kind) => ({ level, kind });
const kindOf = (f: { kind: Kind }) => f.kind;

// Guerriero L8, slot di classe: i talenti "base" hanno solo i livelli 1, 2, 4, 6, 8;
// i livelli 3, 5, 7 li hanno soltanto talenti di archetipo (altra tab)
const feats = [
    feat(1, 'base'), feat(2, 'base'), feat(4, 'base'), feat(6, 'base'), feat(8, 'base'),
    feat(2, 'dedication'), feat(3, 'archetype'), feat(5, 'archetype'), feat(7, 'archetype'),
];

describe('offeredLevels', () => {
    it('nella tab dei talenti base non offre i livelli che hanno solo talenti di altre tab', () => {
        const levels = offeredLevels(feats, 'base', kindOf);
        expect(levels).toEqual([1, 2, 4, 6, 8]);
        expect(levels).not.toContain(3);
        expect(levels).not.toContain(5);
        expect(levels).not.toContain(7);
    });

    it('nella tab archetipo offre solo i suoi livelli', () => {
        expect(offeredLevels(feats, 'archetype', kindOf)).toEqual([3, 5, 7]);
    });

    it('su "Tutti" e senza tab conta ogni genere', () => {
        const all = [1, 2, 3, 4, 5, 6, 7, 8];
        expect(offeredLevels(feats, 'all', kindOf)).toEqual(all);
        expect(offeredLevels(feats, null, kindOf)).toEqual(all);
    });

    it('un livello scelto che la tab non offre più torna a "tutti i livelli"', () => {
        const levels = offeredLevels(feats, 'base', kindOf);
        expect(resolveLevelFilter(3, levels)).toBeNull();
        expect(resolveLevelFilter(4, levels)).toBe(4);
    });
});

describe('ownedFeatSlotLevel (apertura senza livello della voce cliccata)', () => {
    const feats = [
        { featId: 'power-attack', level: 4, slotType: 'class' },
        { featId: 'abc123RawId', level: 2, slotType: 'ancestry' },
        { featId: 'power-attack', level: 8, slotType: 'class' },
        { featId: 'sturdy', level: 6, slotType: 'class' },
    ];
    it('un solo slot: trova il livello per slug, per _id Foundry e per tipo di slot', () => {
        expect(ownedFeatSlotLevel(feats, ['sturdy', undefined], 'class')).toBe(6);
        expect(ownedFeatSlotLevel(feats, ['x', 'abc123RawId'], 'ancestry')).toBe(2);
    });
    it('stesso talento in più slot a livelli diversi (4 e 8): ambiguo → undefined, mai il primo a caso', () => {
        expect(ownedFeatSlotLevel(feats, ['power-attack'], 'class')).toBeUndefined();
    });
    it('più voci allo stesso livello non sono ambigue', () => {
        const same = [{ featId: 'a', level: 3, slotType: 'skill' }, { featId: 'a', level: 3, slotType: 'skill' }];
        expect(ownedFeatSlotLevel(same, ['a'], 'skill')).toBe(3);
    });
    it('tipo di slot diverso o talento non posseduto: undefined (nessun livello nel titolo, mai uno sbagliato)', () => {
        expect(ownedFeatSlotLevel(feats, ['power-attack'], 'general')).toBeUndefined();
        expect(ownedFeatSlotLevel(feats, ['unknown'], 'class')).toBeUndefined();
    });
});

describe('pickerTitleLevel (livello nel titolo del selettore)', () => {
    // Skill Training / un talento di abilità preso due volte: L3 e L7
    const feats = [
        { featId: 'assurance', level: 3, slotType: 'skill' },
        { featId: 'assurance', level: 7, slotType: 'skill' },
        { featId: 'toughness', level: 3, slotType: 'general' },
    ];
    const base = { selectionLevel: null, clickedLevel: null, feats, ids: ['assurance'], slotType: 'skill' };
    it('slot aperto con un livello proprio: vince il livello dello slot', () => {
        expect(pickerTitleLevel({ ...base, selectionLevel: 5, clickedLevel: 7 })).toBe(5);
    });
    it('stesso talento al L3 e al L7, aperto dalla voce del L7: «7» (non il primo, 3)', () => {
        expect(pickerTitleLevel({ ...base, clickedLevel: 7 })).toBe(7);
        expect(pickerTitleLevel({ ...base, clickedLevel: 3 })).toBe(3);
    });
    it('senza livello della voce e due voci a livelli diversi: nessun suffisso', () => {
        expect(pickerTitleLevel(base)).toBeNull();
    });
    it('senza livello della voce e una voce sola: il livello di quella voce', () => {
        expect(pickerTitleLevel({ ...base, ids: ['toughness'], slotType: 'general' })).toBe(3);
    });
    it('talento di abilità in uno slot generale: il livello della voce cliccata arriva comunque (slotType non conta)', () => {
        const inGeneral = [{ featId: 'assurance', level: 5, slotType: 'general' }];
        expect(pickerTitleLevel({ ...base, feats: inGeneral, slotType: 'skill', clickedLevel: 5 })).toBe(5);
        expect(pickerTitleLevel({ ...base, feats: inGeneral, slotType: 'skill' })).toBeNull(); // senza livello: slot sconosciuto, nessun suffisso
    });
    it('nessun talento di partenza o personaggio assente: null', () => {
        expect(pickerTitleLevel({ ...base, ids: [] })).toBeNull();
        expect(pickerTitleLevel({ ...base, ids: [undefined], feats: undefined })).toBeNull();
    });
});

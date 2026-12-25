import { describe, it, expect } from 'vitest';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import type { Character } from '../types';
import type { FeatChoice } from './featChoiceParsing';
import { getChoiceOptions, getFeatSlice } from './featChoiceOptions';

type Filter = NonNullable<FeatChoice['filter']>;

const character = (level: number, className = 'Fighter') =>
    ({ level, classId: getClassIdByName(className), feats: [], skills: [] }) as unknown as Character;

function featChoice(filter: Filter | undefined): FeatChoice {
    return { flag: 'testFeat', prompt: 'x', type: 'feat', filter };
}

/** Il filtro lineare di prima dell'indice (SF-L7): scorre tutti i talenti a ogni richiesta. Serve da riferimento. */
function linearFeatOptions(filter: Filter | undefined, ch: Character | undefined, basis?: number): string[] {
    let feats = getFeats();
    if (filter) {
        if (filter.level !== undefined) feats = feats.filter(f => f.level === filter.level);
        if (filter.category) feats = feats.filter(f => f.category === filter.category);
        if (filter.maxLevel !== undefined) feats = feats.filter(f => f.level <= filter.maxLevel!);
        if (filter.maxLevelHalfCharacterLevel && ch) {
            const max = Math.floor((basis ?? ch.level) / 2);
            feats = feats.filter(f => f.level <= max);
        }
        if (filter.maxAtSlotLevel && ch) {
            const slot = basis ?? ch.level;
            feats = feats.filter(f => f.level <= slot);
        }
        if (filter.belowSlotLevel && ch) {
            const slot = basis ?? ch.level;
            feats = feats.filter(f => f.level < slot);
        }
        if (filter.excludeTraits?.length) {
            const banned = filter.excludeTraits.map(t => t.toLowerCase());
            feats = feats.filter(f => !f.traits.map(t => t.toLowerCase()).some(t => banned.includes(t)));
        }
        if (filter.allTraits?.length) {
            const required = filter.allTraits.map(t => [t.toLowerCase()]);
            feats = feats.filter(f => {
                const have = f.traits.map(t => t.toLowerCase());
                return required.every(opts => opts.some(t => have.includes(t)));
            });
        }
        if (!filter.allTraits?.length && !filter.orTraits?.length && filter.traits?.length) {
            const anyOf = filter.traits.map(t => t.toLowerCase());
            feats = feats.filter(f => anyOf.some(t => f.traits.map(x => x.toLowerCase()).includes(t)));
        }
    }
    return feats.map(f => f.id);
}

const FILTERS: Array<[string, Filter | undefined, number | undefined]> = [
    ['nessun filtro', undefined, undefined],
    ['filtro vuoto', {}, undefined],
    ['categoria class', { category: 'class' }, undefined],
    ['categoria ancestry', { category: 'ancestry' }, undefined],
    ['categoria general', { category: 'general' }, undefined],
    ['categoria skill', { category: 'skill' }, undefined],
    ['livello esatto 1', { level: 1 }, undefined],
    ['livello esatto 4', { level: 4 }, undefined],
    ['categoria + livello esatto', { category: 'class', level: 2 }, undefined],
    ['livello 0', { level: 0 }, undefined],
    ['maxLevel 2', { maxLevel: 2 }, undefined],
    ['maxLevel 0', { maxLevel: 0 }, undefined],
    ['categoria skill + maxLevel 4', { category: 'skill', maxLevel: 4 }, undefined],
    ['categoria + livello + maxLevel', { category: 'class', level: 2, maxLevel: 1 }, undefined],
    ['mezzo livello (L10)', { category: 'class', maxLevelHalfCharacterLevel: true }, undefined],
    ['mezzo livello con slot 8', { maxLevelHalfCharacterLevel: true }, 8],
    ['fino al livello dello slot', { category: 'skill', maxAtSlotLevel: true }, undefined],
    ['fino al livello dello slot 5', { maxAtSlotLevel: true }, 5],
    ['sotto il livello dello slot', { belowSlotLevel: true }, undefined],
    ['sotto il livello dello slot 1', { belowSlotLevel: true }, 1],
    ['bounds combinati', { maxLevel: 6, maxLevelHalfCharacterLevel: true, belowSlotLevel: true, category: 'general' }, 9],
    ['tratti (any-of)', { category: 'class', traits: ['fighter'] }, undefined],
    ['allTraits + livello', { allTraits: ['archetype', 'dedication'], maxLevel: 4 }, undefined],
    ['excludeTraits', { category: 'class', excludeTraits: ['fighter', 'rogue'] }, undefined],
];

describe('getChoiceOptions: indice per categoria/livello (SF-L7)', () => {
    for (const level of [1, 5, 10, 20]) {
        for (const [label, filter, basis] of FILTERS) {
            it(`stesse opzioni e stesso ordine del filtro lineare: ${label}, personaggio L${level}`, () => {
                const ch = character(level);
                const expected = linearFeatOptions(filter, ch, basis);
                const actual = getChoiceOptions(featChoice(filter), ch, undefined, basis);
                expect(actual).toEqual(expected);
            });
        }
    }

    it('senza personaggio i tetti legati al livello dello slot non si applicano (come prima)', () => {
        const filter: Filter = { maxLevelHalfCharacterLevel: true, maxAtSlotLevel: true, belowSlotLevel: true, category: 'class' };
        expect(getChoiceOptions(featChoice(filter))).toEqual(linearFeatOptions(filter, undefined));
    });

    it('i risultati non sono condivisi: modificare un risultato non altera il successivo', () => {
        const filter: Filter = { category: 'class', level: 1 };
        const first = getChoiceOptions(featChoice(filter), character(3));
        expect(first.length).toBeGreaterThan(0);
        first.length = 0;
        const second = getChoiceOptions(featChoice(filter), character(3));
        expect(second).toEqual(linearFeatOptions(filter, character(3)));
    });

    it('getFeatSlice: senza vincoli restituisce l\'elenco intero, con vincoli un sottoinsieme nello stesso ordine', () => {
        const all = getFeats();
        expect(getFeatSlice(all)).toBe(all);
        const slice = getFeatSlice(all, 'general', undefined, 3);
        expect(slice).toEqual(all.filter(f => f.category === 'general' && f.level <= 3));
        // chiamata ripetuta: stessa istanza memoizzata
        expect(getFeatSlice(all, 'general', undefined, 3)).toBe(slice);
    });

    it('getFeatSlice: un elenco diverso (talenti ricaricati o pacchetti custom) invalida la cache', () => {
        const all = getFeats();
        const warm = getFeatSlice(all, 'class', 1);
        const other = [...all].reverse();
        const slice = getFeatSlice(other, 'class', 1);
        expect(slice).not.toBe(warm);
        expect(slice).toEqual(other.filter(f => f.category === 'class' && f.level === 1));
        // tornando al primo elenco si riparte da una cache corretta
        expect(getFeatSlice(all, 'class', 1)).toEqual(all.filter(f => f.category === 'class' && f.level === 1));
    });
});

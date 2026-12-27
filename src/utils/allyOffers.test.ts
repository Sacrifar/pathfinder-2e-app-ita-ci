import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { getAllyOffers, isValidAllyRules, resolveAllyBuff, type AllyBuffEntry } from './allyOffers';

const champion = classes.find(c => c.name === 'Champion')!;

const feat = (featId: string, level: number): CharacterFeat => ({ featId, level, source: 'class' });
const build = (level: number, feats: CharacterFeat[]): Character =>
    ({ ...createEmptyCharacter(), classId: champion.id, level, feats }) as Character;

describe('getAllyOffers: aure derivate dal possesso', () => {
    it('Campione con Aura of Life al livello giusto -> offerta con la chiave attesa', () => {
        const offers = getAllyOffers(build(14, [feat('aura-of-life', 14)]));
        expect(offers).toEqual([{ key: 'aura:champion:aura-of-life', kind: 'aura' }]);
    });

    it('senza il talento -> []', () => {
        expect(getAllyOffers(build(14, []))).toEqual([]);
    });

    it('talento sopra il livello attuale (builder-mode) -> []; risalendo l\'offerta torna', () => {
        const feats = [feat('aura-of-life', 14)];
        expect(getAllyOffers(build(12, feats))).toEqual([]);
        expect(getAllyOffers(build(14, feats))).toHaveLength(1);
    });

    it('featId slug e _id Foundry danno la stessa offerta', () => {
        const bySlug = getAllyOffers(build(14, [feat('aura-of-life', 14)]));
        const byRawId = getAllyOffers(build(14, [feat('YawVDUc9uzREIAnO', 14)]));
        expect(byRawId).toEqual(bySlug);
        expect(byRawId).toHaveLength(1);
    });

    it('piu aure possedute -> una offerta ciascuna, nell\'ordine del catalogo; un talento estraneo non conta', () => {
        const offers = getAllyOffers(build(14, [
            feat('aura-of-righteousness', 14), feat('aura-of-life', 14), feat('marshal-dedication', 2), feat('double-slice', 2),
        ]));
        expect(offers.map(o => o.key)).toEqual([
            'aura:champion:aura-of-life',
            'aura:champion:aura-of-righteousness',
            'aura:marshal:marshals-aura',
        ]);
    });

    it('composizioni e incantesimi non sono mai offerti in automatico', () => {
        const offers = getAllyOffers(build(20, [feat('aura-of-life', 14)]));
        expect(offers.every(o => o.kind === 'aura')).toBe(true);
    });

    it('Cavaliere con Cavalier\'s Banner (slug o _id) -> nessuna offerta dello stendardo', () => {
        for (const featId of ["cavalier's-banner", 'CAaXGhHDMRM3Pt4J']) {
            expect(getAllyOffers(build(4, [feat(featId, 4)]))).toEqual([]);
        }
    });

    it('non muta il personaggio', () => {
        const ch = build(14, [feat('aura-of-life', 14)]);
        const before = JSON.stringify(ch);
        getAllyOffers(ch);
        expect(JSON.stringify(ch)).toBe(before);
    });
});

describe('isValidAllyRules / resolveAllyBuff', () => {
    const flat = { key: 'FlatModifier', selector: 'attack-roll', type: 'status', value: 1 };
    it('accetta le regole ammesse e rifiuta le altre', () => {
        expect(isValidAllyRules([flat])).toBe(true);
        expect(isValidAllyRules([{ key: 'Resistance', type: 'fire', value: 5 }])).toBe(true);
        expect(isValidAllyRules([])).toBe(false);
        expect(isValidAllyRules('x')).toBe(false);
        expect(isValidAllyRules([{ key: 'Strike' }])).toBe(false);
        expect(isValidAllyRules([{ key: 'FlatModifier', type: 'status', value: 1 }])).toBe(false);
        expect(isValidAllyRules([{ ...flat, type: undefined }])).toBe(false);
    });

    const base: Omit<AllyBuffEntry, 'source'> = { key: 'spell:x', name: 'X', nameIt: 'X', category: 'spell', range: 'r', rangeIt: 'r' };
    it('una voce con regole scritte a mano si risolve solo se valide', () => {
        expect(resolveAllyBuff({ ...base, source: { type: 'rules', rules: [flat], level: 3 } })).toEqual({ rules: [flat], level: 3 });
        expect(resolveAllyBuff({ ...base, source: { type: 'rules', rules: [{ key: 'Strike' }] } })).toBeUndefined();
    });
    it('un riferimento a una libreria inesistente non si risolve', () => {
        expect(resolveAllyBuff({ ...base, source: { type: 'library', effectId: 'nonEsiste' } })).toBeUndefined();
    });
});

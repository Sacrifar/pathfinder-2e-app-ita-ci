import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { validateOffer } from '../services/allyOffersValidation';
import { addManualAllyOffer, getAllyOffers, LINGERING_MAX_ROUNDS, maxOfferRounds } from './allyOffers';
import { getAllyBuffEntry } from '../data/allyBuffCatalog';

// B466 — Lingering Composition: «Critical Success The composition lasts 4 rounds. Success The composition lasts 3 rounds. Failure The composition lasts 1 round»
const ANTHEM = 'composition:courageous-anthem';
const feat = (featId: string): CharacterFeat => ({ featId, level: 2, source: 'class' });
const build = (feats: CharacterFeat[]): Character => ({ ...createEmptyCharacter(), level: 4, feats }) as Character;

describe('B466 Lingering Composition: durata delle composizioni offerte', () => {
    it('senza il talento la durata resta 1 round, qualunque cosa si chieda', () => {
        const c = addManualAllyOffer(build([]), { key: ANTHEM, rounds: 4 });
        expect(getAllyOffers(c)).toEqual([{ key: ANTHEM, kind: 'composition', rounds: 1 }]);
    });

    it('con il talento (slug o _id) 3 e 4 round sono ammessi, 5 si riduce a 4, non fornito = 1', () => {
        for (const id of ['lingering-composition', 'sVjATEo8eqkAosNp']) {
            const c = build([feat(id)]);
            expect(getAllyOffers(addManualAllyOffer(c, { key: ANTHEM, rounds: 3 }))[0].rounds).toBe(3);
            expect(getAllyOffers(addManualAllyOffer(c, { key: ANTHEM, rounds: 4 }))[0].rounds).toBe(4);
            expect(getAllyOffers(addManualAllyOffer(c, { key: ANTHEM, rounds: 5 }))[0].rounds).toBe(LINGERING_MAX_ROUNDS);
            expect(getAllyOffers(addManualAllyOffer(c, { key: ANTHEM }))[0].rounds).toBe(1);
        }
    });

    it('il ricevente accetta fino a 4 round per una composizione, ma una voce non-composizione resta al suo tetto', () => {
        expect(validateOffer({ key: ANTHEM, kind: 'composition', rounds: 4 })?.rounds).toBe(4);
        expect(validateOffer({ key: ANTHEM, kind: 'composition', rounds: 9 })?.rounds).toBe(4);
        const bless = getAllyBuffEntry('spell:bless')!;
        expect(maxOfferRounds(bless)).toBe(bless.rounds);
        expect(validateOffer({ key: 'spell:bless', kind: 'spell', rounds: 99 })?.rounds).toBe(bless.rounds);
    });
});

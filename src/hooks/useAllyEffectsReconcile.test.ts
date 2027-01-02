import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getBuffBonus } from '../utils/conditionModifiers';
import { acceptAllyOffer } from '../utils/allyEffects';
import type { ReceivedOffer } from '../utils/allyOffers';
import type { ReceivedOffersResult } from '../services/allyOffersValidation';
import { reconcileCharacterWithOffers } from './useAllyEffectsReconcile';

const anthem: ReceivedOffer = { key: 'composition:courageous-anthem', kind: 'composition', fromUid: 'u-mario', fromName: 'Mario', rounds: 1 };
const withAnthem = (): Character => recalculateCharacter(acceptAllyOffer(recalculateCharacter(createEmptyCharacter() as Character), anthem));
const attack = (c: Character) => getBuffBonus(c.buffs, 'attack');
const result = (r: Partial<ReceivedOffersResult>): ReceivedOffersResult => ({ offers: [], unconfirmed: [], freshUids: [], ...r });

describe('reconcileCharacterWithOffers', () => {
    it('concedente fresco che ha ritirato l\'offerta: effetto tolto e bonus ricalcolato', () => {
        const c = withAnthem();
        expect(attack(c)).toBe(1);
        const next = reconcileCharacterWithOffers(c, result({ freshUids: ['u-mario'] }));
        expect(next.activeEffects ?? []).toHaveLength(0);
        // La funzione non ricalcola (lo fa handleCharacterUpdate della pagina): il bonus sparisce al ricalcolo
        expect(attack(recalculateCharacter(next))).toBe(0);
    });

    it('concedente fresco che ripubblica l\'offerta: nessun cambiamento (stesso oggetto, niente loop)', () => {
        const c = withAnthem();
        const r = result({ offers: [anthem], freshUids: ['u-mario'] });
        const next = reconcileCharacterWithOffers(c, r);
        expect(next).toBe(c);
        expect(reconcileCharacterWithOffers(next, r)).toBe(next);
    });

    it('concedente non fresco: l\'effetto resta, marcato non confermato; la seconda passata non cambia nulla', () => {
        const c = withAnthem();
        const next = reconcileCharacterWithOffers(c, result({}));
        expect(next.activeEffects).toHaveLength(1);
        expect(next.activeEffects![0].fromAlly?.unconfirmed).toBe(true);
        expect(attack(next)).toBe(1);
        expect(reconcileCharacterWithOffers(next, result({}))).toBe(next);
    });

    it('concedente tornato fresco con l\'offerta: perde "non confermato"', () => {
        const unconfirmed = reconcileCharacterWithOffers(withAnthem(), result({}));
        const back = reconcileCharacterWithOffers(unconfirmed, result({ offers: [anthem], freshUids: ['u-mario'] }));
        expect(back.activeEffects![0].fromAlly?.unconfirmed).toBeUndefined();
    });

    it('personaggio senza effetti da alleati: stesso oggetto', () => {
        const c = recalculateCharacter(createEmptyCharacter() as Character);
        expect(reconcileCharacterWithOffers(c, result({ freshUids: ['u-mario'] }))).toBe(c);
    });
});

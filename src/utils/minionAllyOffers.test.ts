// What a minion takes from the session allies: copied like on the character, withdrawn like on the character
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getEffectLibrary } from '../data/effectLibrary';
import { reconcileCharacterWithOffers } from '../hooks/useAllyEffectsReconcile';
import { activateMinionEffect, getMinionNumbers, type MinionNature } from './minionModifiers';
import { acceptMinionAllyOffer } from './minionAllyOffers';
import { createActiveEffect } from './effectInstances';
import { toggleMinionTick } from './minionStates';
import type { ReceivedOffer } from './allyOffers';

const animal: MinionNature = { level: 5, mindless: false, speaks: false, immunities: [] };
const skeleton: MinionNature = { ...animal, mindless: true };
const master = (): Character => ({ ...createEmptyCharacter(), level: 5 });
const anthem: ReceivedOffer = { key: 'composition:courageous-anthem', kind: 'composition', fromUid: 'u-mario', fromName: 'Mario', rounds: 1 };
const bless: ReceivedOffer = { key: 'spell:bless', kind: 'spell', fromUid: 'u-anna', fromName: 'Anna' };
const aura: ReceivedOffer = { key: 'aura:champion:aura-of-life', kind: 'aura', fromUid: 'u-luisa', fromName: 'Luisa' };

const received = (offers: ReceivedOffer[], freshUids: string[]) =>
    ({ offers, unconfirmed: [], freshUids }) as unknown as Parameters<typeof reconcileCharacterWithOffers>[1];

describe('an ally offer taken by a minion', () => {
    it('counts on the minion only, and is taken once', () => {
        const c = acceptMinionAllyOffer(master(), 'wolf', anthem);
        const numbers = getMinionNumbers(c, 'wolf', animal);
        expect(numbers.attack('str', false)).toBe(1);
        expect(numbers.cards[0].effect!.fromAlly!.name).toBe('Mario');
        expect(c.activeEffects ?? []).toEqual([]);
        expect(acceptMinionAllyOffer(c, 'wolf', anthem)).toBe(c);
    });

    it('gives the resistance the ally chose, at the rank it was cast', () => {
        const resist: ReceivedOffer = { key: 'spell:resist-energy', kind: 'spell', fromUid: 'u-anna', fromName: 'Anna', rank: 7, choices: { resistEnergyType: 'fire' } };
        const numbers = getMinionNumbers(acceptMinionAllyOffer(master(), 'wolf', resist), 'wolf', animal);
        expect(numbers.defenses.resistances).toEqual([{ type: 'fire', value: 15 }]);
    });

    it('keeps the Italian name of an entry written by hand', () => {
        const [card] = getMinionNumbers(acceptMinionAllyOffer(master(), 'wolf', aura), 'wolf', animal).cards;
        expect(card.nameIt).toBe('Aura di Vita');
    });

    it('is blocked by a mindless minion when it is mental', () => {
        const c = acceptMinionAllyOffer(master(), 'wolf', bless);
        const numbers = getMinionNumbers(c, 'wolf', skeleton);
        expect(numbers.cards[0].blocked).toBe('mindless');
        expect(numbers.attack('str', false)).toBe(0);
    });

    it('does not replace the card put by hand, and leaves alone when the ally takes it back', () => {
        const def = getEffectLibrary().find(d => d.name === 'Courageous Anthem')!;
        const byHand = activateMinionEffect(master(), 'wolf', createActiveEffect(def, 'hand', {}));
        const both = acceptMinionAllyOffer(byHand, 'wolf', anthem);
        expect(both.minionStates!.wolf.effects).toHaveLength(2);
        const after = reconcileCharacterWithOffers(both, received([], ['u-mario']));
        expect(after.minionStates!.wolf.effects!.map(e => e.id)).toEqual(['hand']);
    });

    it('taken back and taken again does not come back with its boxes ticked', () => {
        const taken = acceptMinionAllyOffer(master(), 'wolf', anthem);
        const fear = getMinionNumbers(taken, 'wolf', animal).cards[0].modifiers.find(m => m.tickKey)!;
        const ticked = toggleMinionTick(taken, 'wolf', fear.tickKey!);
        const withdrawn = reconcileCharacterWithOffers(ticked, received([], ['u-mario']));
        expect(withdrawn.minionStates).toBeUndefined();
        const again = acceptMinionAllyOffer(withdrawn, 'wolf', anthem);
        expect(getMinionNumbers(again, 'wolf', animal).cards[0].modifiers.find(m => m.tickKey)!.ticked).toBe(false);
    });

    it('stays while the ally still offers it, marked unconfirmed when the ally is silent', () => {
        const c = acceptMinionAllyOffer(master(), 'wolf', anthem);
        expect(reconcileCharacterWithOffers(c, received([anthem], ['u-mario']))).toBe(c);
        const silent = reconcileCharacterWithOffers(c, received([], []));
        expect(silent.minionStates!.wolf.effects![0].fromAlly!.unconfirmed).toBe(true);
    });
});

/**
 * Lotto C2: aure rimaste (Demon's Knot offerto agli alleati, La Stella Cava su di sé, B466/B728 hanno i propri test).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { loadContentTranslations } from './i18n';
import { getAllyBuffEntry } from './allyBuffCatalog';
import { getContentNameIt } from './translations';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { acceptAllyOffer } from '../utils/allyEffects';
import { getAllyOffers } from '../utils/allyOffers';
import type { ReceivedOffer } from '../utils/allyOffers';
import { deriveAuraSelfRules } from '../utils/auraSelfEffects';

const fighter = classes.find(c => c.name === 'Fighter')!;
const human = ancestries.find(a => a.name === 'Human')!;
const DEMONS_KNOT = '2TANKQXO6xntX5MT';
const giver = (level: number, extra: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), classId: fighter.id, level, ...extra }) as Character;
const worn = (id: string, name: string, extra: Partial<EquippedItem> = {}): EquippedItem => ({ id, name, bulk: 0, worn: true, ...extra });

describe('Demon\'s Knot: offerta agli alleati', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('voce di catalogo con nome italiano dall\'equipaggiamento e distanza in metri', () => {
        const e = getAllyBuffEntry('aura:item:demons-knot')!;
        expect(e.nameIt).toBe(getContentNameIt('equipment', "Demon's Knot"));
        expect(e.rangeIt).not.toMatch(/\b(ft|feet|piedi)\b/i);
    });

    it('indossata: l\'alleato riceve -1 di stato ai TS di Volonta\' (la penalita\' non si somma ad altre di stato); non indossata: nessuna offerta', () => {
        const key = 'aura:item:demons-knot';
        expect(getAllyOffers(giver(15, { equipment: [worn(DEMONS_KNOT, "Demon's Knot", { worn: false })] })).some(o => o.key === key)).toBe(false);
        const published = getAllyOffers(giver(15, { equipment: [worn(DEMONS_KNOT, "Demon's Knot")] })).find(o => o.key === key)!;
        expect(published).toBeDefined();
        const ally = recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 8, ancestryId: human.id } as Character);
        const before = ally.buffs.filter(b => b.selector === 'will').length;
        const got = recalculateCharacter(acceptAllyOffer(ally, { ...published, fromUid: 'u-giver', fromName: 'Giver' } as ReceivedOffer));
        const penalty = got.buffs.find(b => b.selector === 'will' && b.source?.startsWith('effect:'));
        expect(penalty).toMatchObject({ type: 'status', bonus: -1 });
        expect(got.buffs.filter(b => b.selector === 'will').length).toBe(before + 1);
    });
});

describe('La Stella Cava: su di sé', () => {
    it('la GrantItem «stordito per i Dero» non rende parziale l\'effetto: il +1 di oggetto a Occultismo arriva a chi la tiene (sempre acceso: nessuna spunta)', () => {
        const aura = { key: 'Aura', slug: 'the-hollow-star', radius: 60, effects: [{ affects: 'all', events: ['enter'], uuid: 'Compendium.pf2e.equipment-effects.Item.Effect: The Hollow Star' }] };
        const d = deriveAuraSelfRules(aura, { slug: 'the-hollow-star', kind: 'effect', level: 9 });
        expect(d.skipped).toEqual([]);
        expect(d.rules.map(r => r.rule)).toEqual([expect.objectContaining({ key: 'FlatModifier', selector: 'occultism', type: 'item', value: 1 })]);
        expect(d.toggle).toBeUndefined();
        expect(d.rules[0].rule.predicate).toBeUndefined();
    });
});

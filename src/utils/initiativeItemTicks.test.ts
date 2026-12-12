/**
 * Oggetti il cui bonus all'iniziativa sta solo nel testo. Ognuno vale dopo qualcosa che la scheda non sa, quindi è una spunta sul tiro, mai sempre attiva.
 * Zerk, stadio 1: «+2 item bonus to Perception rolls for initiative, and if you have an addiction to zerk, your melee weapon and unarmed attacks deal an
 * extra 2 damage during the first round of a combat encounter». Lookout's Spyglass, Seek Significance: «the next time within the next hour that you roll
 * Perception for initiative, you gain a +1 item bonus on the roll if you're still carrying the lookout's spyglass on your person». Ghost Scarf: «+1 item
 * bonus to all Perception checks ... to resolve discovering a haunt or rolling initiative when a haunt triggers» (la sua regola sulla Percezione c'è già).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { ancestries } from '../data';
import { getGear } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { listOptionalRollModifiers } from './situationalEffects';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { calculateConditionPenalties } from './conditionModifiers';
import { calculateSkills, getPerceptionMod } from './sheetStats';
import { getInitiativeCheck } from './initiativeSkill';
import { getArmorPenalties } from './armorPenalties';

const none = calculateConditionPenalties([]);
const build = (equipment: EquippedItem[] = []): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 8, ancestryId: ancestries.find(a => a.name === 'Human')!.id, equipment,
} as unknown as Character);
const item = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const gear = getGear().find(g => g.name === name)!;
    return { id: gear.id, instanceId: `i-${gear.id}`, name, bulk: 0, quantity: 1, worn: false, invested: false, ...extra } as unknown as EquippedItem;
};
const skillsOf = (c: Character) => calculateSkills(c, none, getArmorPenalties(0, null));
const ticksOf = (c: Character, source: string) => listOptionalRollModifiers(c).filter(m => m.source === source);
/** Quanto le spunte dell'oggetto aggiungono all'iniziativa tirata con quella statistica: la strada di useInitiativeRoll */
const added = (c: Character, stat: string, source: string) => {
    clearArmedModifiers();
    const { modifier, selectors, existingBonuses } = getInitiativeCheck(c, getPerceptionMod(c, none), skillsOf(c), stat);
    expect(applyArmedModifiers(selectors, modifier, existingBonuses).modifier).toBe(modifier);
    ticksOf(c, source).forEach(m => setArmedModifier(m, true));
    return applyArmedModifiers(selectors, modifier, existingBonuses).modifier - modifier;
};
const labelled = (atom: string) => [en, itDict].map(dict => (dict as Record<string, string>)[`situational.situation.${atom}`]);

afterEach(() => clearArmedModifiers());

describe.each([
    ['Zerk', 2, 'zerk:stage-1'],
    ['Lookout\'s Spyglass', 1, 'lookouts-spyglass:seek-significance'],
] as const)('%s: spunta sull\'iniziativa con la Percezione', (name, value, atom) => {
    it(`+${value} di oggetto solo se spuntata, solo con la Percezione, anche se l'oggetto è nello zaino`, () => {
        const c = build([item(name)]);
        expect(added(c, 'perception', name)).toBe(value);
        expect(added(c, 'stealth', name)).toBe(0);
        const tick = ticksOf(c, name).find(m => m.selectors.includes('initiative-perception'))!;
        expect([tick.bonus, tick.bonusType, tick.conditions]).toEqual([value, 'item', ['perception', atom]]);
        expect(labelled(atom).every(Boolean)).toBe(true);
    });

    it('senza l\'oggetto non c\'è la spunta, e l\'oggetto da solo non cambia nessun numero', () => {
        expect(ticksOf(build(), name)).toEqual([]);
        const [without, carrying] = [build(), build([item(name)])];
        expect(getInitiativeCheck(carrying, getPerceptionMod(carrying, none), skillsOf(carrying), 'perception').modifier)
            .toBe(getInitiativeCheck(without, getPerceptionMod(without, none), skillsOf(without), 'perception').modifier);
    });
});

describe('Zerk, dipendenza', () => {
    it('+2 ai danni in mischia, spunta a parte (primo round, solo con la dipendenza); testi in EN e IT', () => {
        const [tick] = ticksOf(build([item('Zerk')]), 'Zerk').filter(m => m.selectors.includes('melee-damage'));
        expect([tick.bonus, tick.bonusType, tick.conditions]).toEqual([2, 'untyped', ['zerk:addicted-first-round']]);
        expect(labelled('zerk:addicted-first-round').every(Boolean)).toBe(true);
    });
});

describe('Ghost Scarf', () => {
    const worn = () => build([item('Ghost Scarf', { worn: true, invested: true })]);

    it('la spunta sulla Percezione (contro un\'infestazione) vale anche per l\'iniziativa con la Percezione: +1, una sola', () => {
        const c = worn();
        expect(ticksOf(c, 'Ghost Scarf').map(m => [m.bonus, m.bonusType, m.conditions])).toEqual([[1, 'item', ['target:trait:haunt']]]);
        expect(added(c, 'perception', 'Ghost Scarf')).toBe(1);
        expect(added(c, 'stealth', 'Ghost Scarf')).toBe(0);
    });

    it('non investita non dà niente', () => {
        expect(ticksOf(build([item('Ghost Scarf', { worn: true })]), 'Ghost Scarf')).toEqual([]);
    });
});

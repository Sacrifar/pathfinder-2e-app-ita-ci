/**
 * Lotto H1 (L2 del triage 251): die and damage type a feat overrides on ONE Strike (`<strike>-damage`), read on the line of the Strike as the player sees it.
 * The sources the audit (STRIKE_OVERRIDE_PROVEN / UNARMED_TYPE_PROVEN in ruleCoverage.ts) counts as read are the ones with a test here.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries } from '../data';
import { getFeats, getHeritages, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getRuleGrantedStrikes } from './grantedUnarmedStrikes';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';

const featEntry = (name: string, choices?: unknown[]): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'ancestry', slotType: 'ancestry', ...(choices ? { choices } : {}) } as CharacterFeat;
};
const build = (anc: string, heritage: string | undefined, level: number, feats: CharacterFeat[], over: Partial<Character> = {}): Character => {
    const a = ancestries.find(x => x.name === anc);
    if (!a) throw new Error(`ancestry ${anc} not found`);
    const h = heritage ? getHeritages().find(x => x.name === heritage) : undefined;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, ancestryId: a.id, heritageId: h?.id, feats, ...over } as Character);
};
/** The line of a Strike as the weapon card shows it («1d6+4 slashing») */
const lineOf = (c: Character, id: string) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === id);
    expect(item, `Strike ${id}`).toBeDefined();
    return getStrikeLine(c, item!, { language: 'en', t: k => k }).damageText;
};
const strikeId = (c: Character, key: string) => getRuleGrantedStrikes(c).find(w => w.id.endsWith(`-${key}`))?.id ?? `missing-${key}`;

describe('L2: override of the die or the type of one Strike, on the line of the Strike', () => {
    it('Automaton Armament: the claw 1d4 -> 1d6 and the pincer 1d6 -> 1d8 only with the Enhancement (Lesser Augmentation)', () => {
        const plain = build('Automaton', undefined, 10, [featEntry('Automaton Armament', ['claw'])]);
        expect(lineOf(plain, strikeId(plain, 'claw'))).toMatch(/^1d4\b/);
        const enhanced = build('Automaton', undefined, 10, [featEntry('Automaton Armament', ['claw']), featEntry('Lesser Augmentation', ['automaton-armament'])]);
        expect(lineOf(enhanced, strikeId(enhanced, 'claw'))).toMatch(/^1d6\b/);
        const pincer = build('Automaton', undefined, 10, [featEntry('Automaton Armament', ['pincer']), featEntry('Lesser Augmentation', ['automaton-armament'])]);
        expect(lineOf(pincer, strikeId(pincer, 'pincer'))).toMatch(/^1d8\b/);
        // the other Strike of the feat does not move: the Enhancement of another feat leaves the claw alone
        const other = build('Automaton', undefined, 10, [featEntry('Automaton Armament', ['claw']), featEntry('Lesser Augmentation', ['energy-beam'])]);
        expect(lineOf(other, strikeId(other, 'claw'))).toMatch(/^1d4\b/);
    });
    it('Puncturing Horn: horn 1d6, 1d8 for a xyloshi', () => {
        const plain = build('Kashrishi', undefined, 3, [featEntry('Puncturing Horn')]);
        expect(lineOf(plain, strikeId(plain, 'horn'))).toMatch(/^1d6\b/);
        const xyloshi = build('Kashrishi', 'Xyloshi', 3, [featEntry('Puncturing Horn')]);
        expect(lineOf(xyloshi, strikeId(xyloshi, 'horn'))).toMatch(/^1d8\b/);
    });
    it('Petrified Skin: stone fist 1d8, 1d10 under half the Hit Points', () => {
        const full = build('Human', undefined, 12, [featEntry('Petrified Skin')]);
        expect(lineOf(full, strikeId(full, 'stone-fist'))).toMatch(/^1d8\b/);
        const hurt = { ...full, hitPoints: { ...full.hitPoints, current: Math.floor(full.hitPoints.max / 3) } } as Character;
        expect(lineOf(hurt, strikeId(hurt, 'stone-fist'))).toMatch(/^1d10\b/);
    });
    it('Energy Beam: 1d4 fire, 1d6 with the Enhancement (the die steps up once: not to d8 although the Strike is altered twice)', () => {
        const plain = build('Automaton', undefined, 10, [featEntry('Energy Beam')]);
        expect(lineOf(plain, strikeId(plain, 'energy-beam'))).toMatch(/^1d4\b/);
        const enhanced = build('Automaton', undefined, 10, [featEntry('Energy Beam'), featEntry('Lesser Augmentation', ['energy-beam'])]);
        expect(lineOf(enhanced, strikeId(enhanced, 'energy-beam'))).toMatch(/^1d6\b/);
    });
    it('Powerful Lash: the lash of the Thlipit Contestant steps from 1d4 to 1d6 (the die has at most 6 faces), and gains sweep', () => {
        const c = build('Human', undefined, 6, [featEntry('Thlipit Contestant Dedication'), featEntry('Powerful Lash')]);
        const id = strikeId(c, 'lash');
        expect(lineOf(c, id)).toMatch(/^1d6\b/);
        expect(getRuleGrantedStrikes(c).find(w => w.id === id)!.traits).toContain('sweep');
    });
    it('Hand of the Lich: the fist is 1d6 and deals void damage', () => {
        const c = build('Human', undefined, 14, [featEntry('Hand of the Lich')]);
        expect(lineOf(c, 'fist')).toMatch(/^1d6.* void/);
    });
    it('Ghost Dedication: the fist and the unarmed Strikes deal void damage; a weapon in hand does not', () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const equipment = [{ id: sword.id, name: sword.name, bulk: 1, wielded: { hands: 1 } }] as never;
        const ghost = build('Automaton', undefined, 10, [featEntry('Ghost Dedication'), featEntry('Energy Beam')], { equipment });
        expect(lineOf(ghost, 'fist')).toMatch(/ void$/);
        expect(lineOf(ghost, strikeId(ghost, 'energy-beam'))).toMatch(/ void$/);
        // the weapon in hand keeps its own type: the ghost's unarmed attacks only
        expect(lineOf(ghost, sword.id)).toMatch(/ slashing$/);
        const living = build('Automaton', undefined, 10, [featEntry('Energy Beam')]);
        expect(lineOf(living, 'fist')).toMatch(/ bludgeoning$/);
        expect(lineOf(living, strikeId(living, 'energy-beam'))).toMatch(/ fire$/);
    });
    it('level: below the level of the feat (Ghost Dedication 2, Hand of the Lich 14) the fist stays bludgeoning; going back up restores the void', () => {
        const ghostLow = build('Automaton', undefined, 1, [featEntry('Ghost Dedication')]);
        expect(lineOf(ghostLow, 'fist')).toMatch(/ bludgeoning$/);
        expect(lineOf(build('Automaton', undefined, 2, [featEntry('Ghost Dedication')]), 'fist')).toMatch(/ void$/);
        expect(lineOf(build('Human', undefined, 13, [featEntry('Hand of the Lich')]), 'fist')).toMatch(/ bludgeoning$/);
        expect(lineOf(build('Human', undefined, 14, [featEntry('Hand of the Lich')]), 'fist')).toMatch(/ void$/);
    });
});

import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getWitchDedicationPatronSkill } from './featSkillGrantWalk';
import { chosenFeats } from './__fixtures__/chosenFeats';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const rank = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency ?? 'untrained';
const make = (cls: string, level: number, feats: unknown[], over: Partial<Character> = {}) =>
    ({ ...createEmptyCharacter(), classId: classes.find(c => c.name === cls)!.id, level, feats, ...over }) as unknown as Character;
const cf = (name: string, level = 2, extra: Record<string, unknown> = {}) => ({ featId: feat(name).rawId || feat(name).id, level, source: 'class', ...extra });

describe('B3 (E2): abilita concesse solo dal testo, verificate a mano', () => {
    it('Ice Crafter: Artigianato addestrata, esperta se gia addestrata', () => {
        const feats = [cf('Pactbound Dedication'), cf('Ice Crafter', 4)];
        expect(rank(recalculateCharacter(make('Fighter', 4, feats)), 'Crafting')).toBe('trained');
        expect(rank(recalculateCharacter(make('Wizard', 4, feats)), 'Crafting')).toBe('trained');
        const alch = recalculateCharacter(make('Alchemist', 4, feats));
        expect(rank(alch, 'Crafting')).toBe('expert');
    });

    it('Zephyr Guard Dedication: Katapesh Lore (Society resta alla regola Foundry, senza doppio rango)', () => {
        const out = recalculateCharacter(make('Fighter', 2, [cf('Zephyr Guard Dedication')]));
        expect(rank(out, 'Katapesh Lore')).toBe('trained');
        expect(rank(out, 'Society')).toBe('trained');
    });

    it('Know the Beat: una delle quattro Lore scelta', () => {
        const out = recalculateCharacter(make('Fighter', 4, [cf('Zephyr Guard Dedication'), cf('Know the Beat', 4, { choices: ['Legal Lore'] })]));
        expect(rank(out, 'Legal Lore')).toBe('trained');
        expect(rank(out, 'Guild Lore')).toBe('untrained');
    });

    it('Witch Dedication: abilita della tradizione del patrono (Baba Yaga -> Occultismo), libera se gia addestrata', () => {
        const w = cf('Witch Dedication', 2, { choiceMap: { 'witch-dedication_patron_0': 'baba-yaga' }, choices: ['baba-yaga'] });
        const ch = make('Fighter', 2, [w]);
        expect(getWitchDedicationPatronSkill(ch)).toBe('Occultism');
        expect(rank(recalculateCharacter(ch), 'Occultism')).toBe('trained');
        // senza patrono scelto: nessuna abilita
        expect(getWitchDedicationPatronSkill(make('Fighter', 2, [cf('Witch Dedication')]))).toBeUndefined();
    });

    it('invariante builder: sopra il livello non conta ma il talento resta', () => {
        const feats = [cf('Ice Crafter', 4)];
        const low = recalculateCharacter(make('Fighter', 3, feats));
        expect(rank(low, 'Crafting')).toBe('untrained');
        expect(chosenFeats(low.feats)).toHaveLength(1);
    });

    it('Gunslinger Dedication: abilita della Way scelta (Drifter)', () => {
        const ch = make('Wizard', 2, [cf('Gunslinger Dedication')], { gunslingerArchetype: { selectedWay: 'drifter' } } as Partial<Character>);
        const out = recalculateCharacter(ch);
        expect(rank(out, 'Acrobatics')).toBe('trained');
    });
});

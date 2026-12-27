import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getEffectByName } from '../data/effectLibrary';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects } from './situationalEffects';
import { createActiveEffect } from './effectInstances';

/**
 * L-K16-3b-2: the new `staticDegree` list is the only addition to collectSituationalEffects. Groups, roll modifiers and unresolved
 * rules of three test characters must stay exactly as before (fixture generated with the code of L-K16-3b-1: UPDATE_NOCHANGE_BASELINE=1).
 */
const FIXTURE = new URL('./situationalNoChange.baseline.json', import.meta.url);

const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' }; // not 'ancestry': the fixtures pair feats with the wrong ancestry and B499 now ignores invalid ancestry feats
};
const build = (className: string, level: number, ancestry: string, feats: CharacterFeat[] = [], effects: string[] = [], extra: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === className)!.id, level, ancestryId: ancestries.find(a => a.name === ancestry)!.id, feats,
        activeEffects: effects.map((n, i) => createActiveEffect(getEffectByName(n)!, `e${i}`, { rank: 3 })), ...extra,
    } as Character);

const characters = (): Record<string, Character> => ({
    fighter: build('Fighter', 5, 'Halfling', [feat('Sure Feet'), feat('Ageless Patience', 5)]),
    monk: build('Monk', 7, 'Human', [], [], { monkPathToPerfection: ['fortitude', 'reflex', 'will'] } as Partial<Character>),
    investigator: build('Investigator', 10, 'Human', [feat('Just the Facts')], ['Heroism']),
});

const snapshot = (c: Character) => {
    const { groups, rollModifiers, unresolved } = collectSituationalEffects(c);
    return JSON.parse(JSON.stringify({ groups, rollModifiers, unresolved }));
};

describe('collectSituationalEffects: nessuna variazione fuori da AdjustDegreeOfSuccess (L-K16-3b-2)', () => {
    it('gruppi, spunte e promemoria di 3 personaggi di prova identici al baseline', () => {
        const actual = Object.fromEntries(Object.entries(characters()).map(([k, c]) => [k, snapshot(c)]));
        if (process.env.UPDATE_NOCHANGE_BASELINE === '1' || !existsSync(FIXTURE)) writeFileSync(FIXTURE, JSON.stringify(actual, null, 1));
        const baseline = JSON.parse(readFileSync(FIXTURE, 'utf8'));
        for (const key of Object.keys(actual)) expect(actual[key], key).toEqual(baseline[key]);
    });
});

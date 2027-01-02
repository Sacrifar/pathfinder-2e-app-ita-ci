import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { collectSituationalEffects } from './situationalEffects';

// Lotto 1 volo (docs/report/analisi-volo-talenti.md): impulsi del Cinetista che concedono un volo con la spunta del pannello situazionale.
const kineticist = classes.find(c => c.name === 'Kineticist')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (feats: CharacterFeat[], level: number, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: kineticist.id, level, feats, ancestryId: human, ...extra } as Character);
const toggle = (c: Character, atom: string, on = true) => recalculateCharacter(setSituationToggle(c, atom, on));
const fly = (c: Character) => (c.speed as unknown as Record<string, number | undefined>).fly;
const land = (c: Character) => (c.speed as unknown as Record<string, number>).land;
const atoms = (c: Character) => JSON.stringify(collectSituationalEffects(c));

describe("Crowned in Tempest's Fury: volo", () => {
    const ATOM = 'self:effect:crowned-in-tempests-fury';
    it('spunta accesa: volo 20 + 10 di stato = 30; spenta: nessun volo', () => {
        const base = build([feat("Crowned in Tempest's Fury", 18)], 18);
        expect(fly(base)).toBeUndefined();
        expect(fly(toggle(base, ATOM))).toBe(30);
        expect(fly(toggle(toggle(base, ATOM), ATOM, false))).toBeUndefined();
    });
    it('con Cyclonic Ascent il volo e max(30, terra) (+ bonus di stato): almeno 35', () => {
        const base = build([feat("Crowned in Tempest's Fury", 18), feat('Cyclonic Ascent', 8)], 18);
        expect(fly(base)).toBeUndefined();
        expect(fly(toggle(base, ATOM))!).toBeGreaterThanOrEqual(35);
    });
});

describe('Liberating Dive: volo', () => {
    const ATOM = 'self:effect:liberating-dive';
    it('terra 25, spunta accesa: volo 40; spenta: nessun volo; la spunta e elencata', () => {
        const base = build([feat('Liberating Dive', 14)], 14);
        expect(land(base)).toBe(25);
        expect(fly(base)).toBeUndefined();
        expect(atoms(base)).toContain(ATOM);
        expect(fly(toggle(base, ATOM))).toBe(40);
        expect(fly(toggle(toggle(base, ATOM), ATOM, false))).toBeUndefined();
    });
});

// Lotto 5 volo: volo attivato senza regole Foundry (spunta del pannello situazionale), classi e archetipi diversi
describe('Volo attivato da spunta (Lotto 5)', () => {
    const buildAny = (feats: CharacterFeat[], level: number, classId = kineticist.id): Character =>
        recalculateCharacter({ ...createEmptyCharacter(), classId, level, feats, ancestryId: human } as Character);
    const cls = (n: string) => classes.find(c => c.name === n)!.id;
    const check = (c: Character, atom: string, expected: number) => {
        expect(fly(c)).toBeUndefined();
        expect(atoms(c)).toContain(atom);
        expect(fly(toggle(c, atom))).toBe(expected);
        expect(fly(toggle(toggle(c, atom), atom, false))).toBeUndefined();
    };

    it('Fly on Shadowed Wings: volo = terra e resistenza precisione = livello', () => {
        const atom = 'self:effect:fly-on-shadowed-wings';
        const c = buildAny([feat('Fly on Shadowed Wings', 10)], 10, cls('Animist'));
        check(c, atom, land(c));
        const on = toggle(c, atom);
        expect(on.resistances.find(r => r.type === 'precision')?.value).toBe(10);
    });
    it('Rise Up!: volo = max(terra, 20)', () => {
        const c = buildAny([feat('Rose Warden Dedication', 2), feat('Rise Up!', 12)], 12);
        check(c, 'self:effect:rise-up', Math.max(20, land(c)));
    });
    it('Klingegeist: volo 30', () => {
        // La Dedizione del Fantasma dà già un volo pari alla Velocità: a spunta spenta il talento non deve aggiungere niente a quello
        const chain = [feat('Ghost Dedication', 2), feat('Headless Haunt', 4)];
        const c = buildAny([...chain, feat('Klingegeist', 10)], 10);
        const atom = 'self:effect:klingegeist';
        const without = fly(buildAny(chain, 10));
        expect(without).toBe(land(c));
        expect(fly(c)).toBe(without);
        expect(atoms(c)).toContain(atom);
        expect(fly(toggle(c, atom))).toBe(30);
        expect(fly(toggle(toggle(c, atom), atom, false))).toBe(without);
    });
    it('Sanguine Evasion: volo = terra', () => {
        const c = buildAny([feat('Sanguine Evasion', 18)], 18, cls('Rogue'));
        check(c, 'self:effect:sanguine-evasion', land(c));
    });
    it('Unlimited Ghost Flight: +10 di stato al volo di Ghost Dedication (= terra)', () => {
        const ded = feat('Ghost Dedication', 2);
        const c = buildAny([ded, feat('Unlimited Ghost Flight', 14)], 14);
        const atom = 'self:effect:unlimited-ghost-flight';
        expect(fly(c)).toBe(land(c));
        expect(atoms(c)).toContain(atom);
        expect(fly(toggle(c, atom))).toBe(land(c) + 10);
        expect(fly(toggle(toggle(c, atom), atom, false))).toBe(land(c));
    });
    it('Ghost Flight (solo altezza): nessuna spunta di velocita', () => {
        const c = buildAny([feat('Ghost Dedication', 2), feat('Ghost Flight', 8)], 8);
        expect(atoms(c)).not.toContain('ghost-flight');
        expect(fly(c)).toBe(land(c));
    });
});

describe('Furnace Form: volo', () => {
    const ATOM = 'self:effect:furnace-form';
    it('spunta accesa: volo 40; spenta: nessun volo', () => {
        const base = build([feat('Furnace Form', 12)], 12);
        expect(fly(base)).toBeUndefined();
        expect(atoms(base)).toContain(ATOM);
        expect(fly(toggle(base, ATOM))).toBe(40);
        expect(fly(toggle(toggle(base, ATOM), ATOM, false))).toBeUndefined();
    });
});

// Mighty Wings (Dragon Disciple 18): volo permanente pari alla Velocità; lanciando Ali di Drago il volo sale a 90 piedi
// per la durata, salvo che la Velocità sia più alta.
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { ActiveEffect, Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getEffectByName } from '../data/effectLibrary';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';
import { collectSituationalEffects } from './situationalEffects';
import { describeActiveEffect } from './effectDescribe';

const sorcerer = classes.find(c => c.name === 'Sorcerer')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const dragonWings = (): ActiveEffect => {
    const def = getEffectByName('Dragon Wings')!;
    return createActiveEffect(def, `inst-${def.id}`, { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) });
};
/** La Dedizione che Mighty Wings richiede c'è sempre: la differenza la fa solo il talento */
const build = (feats: CharacterFeat[], activeEffects: ActiveEffect[] = [], level = 18): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: sorcerer.id, level, ancestryId: human, feats: [feat('Dragon Disciple Dedication', 2), ...feats], activeEffects,
} as Character);
const speed = (c: Character, type: 'land' | 'fly') => (c.speed as unknown as Record<string, number | undefined>)[type];
const mighty = [feat('Mighty Wings', 18)];

describe('Mighty Wings: volo', () => {
    it('senza Ali di Drago il volo è pari alla Velocità', () => {
        const c = build(mighty);
        expect(speed(c, 'fly')).toBe(speed(c, 'land'));
    });

    it('con Ali di Drago attivo il volo è 90 piedi', () => {
        const c = build(mighty, [dragonWings()]);
        expect(speed(c, 'fly')).toBe(Math.max(90, speed(c, 'land')!));
    });

    it('vale anche quando la scheda salva il talento come slug', () => {
        const c = build([{ featId: 'mighty-wings', level: 18, source: 'class' }], [dragonWings()]);
        expect(speed(c, 'fly')).toBe(Math.max(90, speed(c, 'land')!));
    });

    it('senza il talento Ali di Drago resta quello dell\'incantesimo (60 piedi o la Velocità)', () => {
        const c = build([], [dragonWings()]);
        expect(speed(c, 'fly')).toBe(Math.max(60, speed(c, 'land')!));
    });

    it('il riquadro dell\'effetto scrive una sola Velocità di volo, quella che vale', () => {
        const lines = (c: Character) => describeActiveEffect(c, c.activeEffects![0], k => k, 'en').join('\n');
        expect(lines(build(mighty, [dragonWings()]))).toContain('90');
        expect(lines(build(mighty, [dragonWings()]))).not.toContain('60');
        expect(lines(build([], [dragonWings()]))).toContain('60');
        expect(lines(build([], [dragonWings()]))).not.toContain('90');
    });

    it('sotto il livello del talento Ali di Drago torna a 60 piedi', () => {
        const c = build(mighty, [dragonWings()], 17);
        expect(speed(c, 'fly')).toBe(Math.max(60, speed(c, 'land')!));
    });

    it('il pannello situazionale non offre un secondo interruttore per Ali di Drago', () => {
        expect(JSON.stringify(collectSituationalEffects(build(mighty)))).not.toContain('self:effect:dragon-wings');
        expect(JSON.stringify(collectSituationalEffects(build(mighty, [dragonWings()])))).not.toContain('self:effect:dragon-wings');
    });
});

/**
 * Rilevatori delle Dedizioni d'archetipo (ghost, gunslinger, psychic, swashbuckler, thaumaturge, werecreature) e
 * Intense Implement del taumaturgo (lotto sf2-4c-archetipi): un talento REALE messo a mano nello slot 'archetype' vale solo con
 * Archetipo Gratuito acceso (spento: rilevatore falso, la voce resta in `feats`); una voce con livello sopra quello del PG non
 * ha effetto (a livello pari si'). Il fantasma ha un proprio controllo di livello: qui si prova solo la parte «inattivo».
 */

import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { hasGhostDedication, getGhostDedication } from './ghostArchetype';
import { hasGunslingerDedication, isGunslingerArchetype } from './gunslingerArchetype';
import { hasPsychicDedication } from './psychicArchetype';
import { hasSwashbucklerDedication } from './swashbucklerArchetype';
import { hasThaumaturgeDedication } from './thaumaturgeArchetype';
import { hasWerecreatureDedication } from './werecreatureArchetype';
import { getThirdAdeptImplement } from './thaumaturgeImplement';

const feat = (name: string) => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat non trovato: ${name}`);
    return f;
};
const entry = (name: string, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId: feat(name).id, level: 2, source: 'class', slotType: 'archetype', ...extra });
const hero = (feats: CharacterFeat[], freeArchetype: boolean, level = 20, extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(),
    classId: getClassIdByName('Fighter')!,
    level,
    variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
    feats,
    ...extra,
});

const DETECTORS: Array<[string, string, (c: Character) => boolean]> = [
    ['Ghost Dedication', 'hasGhostDedication', hasGhostDedication],
    ['Gunslinger Dedication', 'hasGunslingerDedication', hasGunslingerDedication],
    ['Psychic Dedication', 'hasPsychicDedication', hasPsychicDedication],
    ['Swashbuckler Dedication', 'hasSwashbucklerDedication', hasSwashbucklerDedication],
    ['Thaumaturge Dedication', 'hasThaumaturgeDedication', hasThaumaturgeDedication],
    ['Werecreature Dedication', 'hasWerecreatureDedication', hasWerecreatureDedication],
];

describe('Dedizioni d\'archetipo: slot archetype con Archetipo Gratuito spento = nessun effetto', () => {
    for (const [name, label, detector] of DETECTORS) {
        it(`${label}: falso da spento (la voce resta), vero da acceso e in slot di classe`, () => {
            const feats = [entry(name)];
            const off = hero(feats, false);
            expect(detector(off)).toBe(false);
            expect(off.feats).toHaveLength(1);
            expect(detector(hero(feats, true))).toBe(true);
            // la stessa Dedizione in uno slot di classe conta anche a variante spenta
            expect(detector(hero([{ ...feats[0], slotType: 'class' }], false))).toBe(true);
        });
    }

    it('getGhostDedication e isGunslingerArchetype seguono lo stesso filtro', () => {
        expect(getGhostDedication(hero([entry('Ghost Dedication')], false))).toBeUndefined();
        expect(getGhostDedication(hero([entry('Ghost Dedication')], true))?.featId).toBe(feat('Ghost Dedication').id);
        expect(isGunslingerArchetype(hero([entry('Gunslinger Dedication')], false))).toBe(false);
        expect(isGunslingerArchetype(hero([entry('Gunslinger Dedication')], true))).toBe(true);
    });

    it('Intense Implement (taumaturgo): terzo implemento adepto solo con il talento attivo', () => {
        const thaumaturge = { classId: getClassIdByName('Thaumaturge')!, thaumaturgeImplements: { implements: ['tome', 'mirror', 'bell'], adeptImplements: ['tome', 'mirror'] } } as Partial<Character>;
        const feats = [entry('Intense Implement', { level: 18 })];
        expect(getThirdAdeptImplement(hero(feats, false, 18, thaumaturge))).toBeUndefined();
        expect(getThirdAdeptImplement(hero(feats, true, 18, thaumaturge))).toBe('bell');
        // in uno slot di classe vale anche a variante spenta
        expect(getThirdAdeptImplement(hero([{ ...feats[0], slotType: 'class' }], false, 18, thaumaturge))).toBe('bell');
    });
});

describe('Dedizioni d\'archetipo: voce con livello sopra quello del PG non ha effetto', () => {
    // Ghost ha un controllo di livello proprio (feat.level <= character.level): stessa regola, provata a parte
    for (const [name, label, detector] of DETECTORS) {
        it(`${label}: voce a livello 6 inattiva a livello 5, attiva a livello 6; la voce resta in feats`, () => {
            const feats = [entry(name, { level: 6, slotType: 'class' })];
            const low = hero(feats, false, 5);
            expect(detector(low)).toBe(false);
            expect(low.feats).toHaveLength(1);
            expect(detector(hero(feats, false, 6))).toBe(true);
            expect(detector(hero(feats, false, 7))).toBe(true);
        });
    }

    it('Intense Implement preso a livello 18 non conta a livello 17, conta a livello 18', () => {
        const thaumaturge = { classId: getClassIdByName('Thaumaturge')!, thaumaturgeImplements: { implements: ['tome', 'mirror', 'bell'], adeptImplements: ['tome', 'mirror'] } } as Partial<Character>;
        const feats = [entry('Intense Implement', { level: 18, slotType: 'class' })];
        expect(getThirdAdeptImplement(hero(feats, false, 17, thaumaturge))).toBeUndefined();
        expect(getThirdAdeptImplement(hero(feats, false, 18, thaumaturge))).toBe('bell');
    });
});

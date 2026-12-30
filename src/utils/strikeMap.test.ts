import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, getFeats } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getPassiveMapStep, hasAgileGrace } from './strikeMap';
import { calculateMAP } from './weaponCalculations';
import { calculateWeaponAttack } from './pf2e-math';
import { getFighterStrikeModifiers } from './fighterStrikeModifiers';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { collectSituationalEffects, listOptionalRollModifiers } from './situationalEffects';

const feat = getFeats().find(f => f.id === 'agile-grace')!;
const build = (featId: string | null, level = 10): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level,
        feats: featId ? [{ featId, level: 10, source: 'class', choices: [] }] : [],
    } as Partial<Character> as Character);

const dagger = getWeapons().find(w => w.name === 'Dagger')!;
const longsword = getWeapons().find(w => w.name === 'Longsword')!;

describe('Agile Grace: MAP -3/-6 con armi agili', () => {
    it('rileva il talento sia per slug sia per _id Foundry', () => {
        expect(hasAgileGrace(build(feat.id))).toBe(true);
        expect(hasAgileGrace(build(feat.rawId!))).toBe(true);
        expect(hasAgileGrace(build(null))).toBe(false);
    });
    it('oggetto nudo { feats } (senza level ne variantRules): conta ogni voce, anche di livello alto; con level definito vale il filtro di livello', () => {
        const entry = { featId: 'agile-grace', level: 10, source: 'class', choices: [] } as unknown as Character['feats'][number];
        expect(hasAgileGrace({ feats: [entry] })).toBe(true);
        expect(getPassiveMapStep({ feats: [entry] }, ['agile'])).toBe(3);
        expect(hasAgileGrace({ feats: [] })).toBe(false);
        expect(hasAgileGrace({ feats: [entry], level: 9 })).toBe(false);
        expect(hasAgileGrace({ feats: [entry], level: 10 })).toBe(true);
    });
    it('Agile Grace come slug in slot archetipo: con Archetipo Gratuito spento è inattivo (MAP agile -4/-8), acceso vale (-3/-6)', () => {
        const base = build(null);
        const inArchetypeSlot = (freeArchetype: boolean): Character => ({
            ...base,
            feats: [{ featId: 'agile-grace', level: 10, source: 'class', slotType: 'archetype', choices: [] }] as unknown as Character['feats'],
            variantRules: { ...base.variantRules, freeArchetype },
        });
        const off = inArchetypeSlot(false);
        expect(hasAgileGrace(off)).toBe(false);
        expect(getPassiveMapStep(off, ['agile'])).toBe(4);
        expect(calculateMAP(true, getPassiveMapStep(off, ['agile']))).toEqual({ first: 0, second: -4, third: -8 });
        const on = inArchetypeSlot(true);
        expect(hasAgileGrace(on)).toBe(true);
        expect(getPassiveMapStep(on, ['agile'])).toBe(3);
        expect(calculateMAP(true, getPassiveMapStep(on, ['agile']))).toEqual({ first: 0, second: -3, third: -6 });
    });
    it('passo della penalita: 5 standard, 4 agile, 3 agile con Agile Grace', () => {
        const withFeat = build(feat.id);
        expect(getPassiveMapStep(build(null), ['agile'])).toBe(4);
        expect(getPassiveMapStep(build(null), ['finesse'])).toBe(5);
        expect(getPassiveMapStep(withFeat, ['finesse', 'agile'])).toBe(3);
        expect(getPassiveMapStep(withFeat, ['two-hand-d12'])).toBe(5);
        expect(getPassiveMapStep(withFeat, undefined)).toBe(5);
    });
    it('calculateMAP: valori -3/-6 con il passo di Agile Grace', () => {
        expect(calculateMAP(true)).toEqual({ first: 0, second: -4, third: -8 });
        expect(calculateMAP(false)).toEqual({ first: 0, second: -5, third: -10 });
        expect(calculateMAP(true, 3)).toEqual({ first: 0, second: -3, third: -6 });
    });
    it('calculateWeaponAttack: [primo, secondo, terzo] con -3/-6', () => {
        const c = build(feat.id);
        const [a, b, d] = calculateWeaponAttack(c, dagger);
        expect([a - b, a - d]).toEqual([3, 6]);
        const [la, lb, ld] = calculateWeaponAttack(c, longsword);
        expect([la - lb, la - ld]).toEqual([5, 10]);
    });
    it('non resta come spunta opzionale (ne duplicata dalla regola Foundry)', () => {
        const c = build(feat.id);
        expect(getFighterStrikeModifiers(c, { damage: '1d4', traits: ['agile'], range: null }).some(m => m.mapPenalty !== undefined)).toBe(false);
        const mods = getWeaponOptionalModifiers(c, dagger, undefined, undefined, 'k');
        expect(mods.some(m => m.mapPenalty !== undefined)).toBe(false);
    });
    it('il pannello Effetti situazionali non elenca Agile Grace (nessun toggle fantasma)', () => {
        const c = build(feat.id);
        const e = collectSituationalEffects(c);
        const all = [...e.groups.flatMap(g => g.effects), ...e.rollModifiers, ...e.unresolved];
        expect(all.some(x => x.kind === 'map')).toBe(false);
        expect(JSON.stringify(all)).not.toMatch(/agile-grace|Agile Grace/i);
        expect(listOptionalRollModifiers(c).some(m => m.mapPenalty !== undefined)).toBe(false);
    });
});

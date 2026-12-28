/**
 * Residui dei lotti 3/4a/4b «talenti attivi»: con Archetipo Gratuito spento un talento in uno slot 'archetype' è inattivo e questi
 * lettori non lo vedono; con freeArchetype:true lo vedono (getActiveFeats, featSlotUsage.ts). Un talento della stessa classe in
 * uno slot 'class' resta attivo con la variante spenta (nessun falso negativo).
 */
import { describe, expect, it } from 'vitest';
import { classes } from '../data';
import { getDeities } from '../data/deities';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getFeats } from '../data/pf2e-loader';
import { hasReachOfTheDead } from './necromancerSimpleFeats';
import { getClericFeatReminders } from './clericReminders';
import { getSyncretismPicks } from './clericSyncretism';
import { hasDeadlySimplicity } from './clericWeapon';
import { hasUntamedForm } from './druidWildShape';
import { hasAlchemicalFamiliar } from './alchemicalFamiliar';
import { getBombRangeIncrement } from './alchemistBombs';
import { hasBarbarianFeat } from './barbarianFeatEffects';
import { ensureFuryBonusFeat, FURY_INSTINCT_GRANT } from './barbarianFuryFeat';
import { getMaxIkons } from './exemplarIkons';

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const feat = (featId: string, level: number, slotType: CharacterFeat['slotType'], extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId, level, source: 'class', slotType, ...extra });
const build = (className: string, level: number, f: CharacterFeat, freeArchetype: boolean, extra: Partial<Character> = {}): Character => {
    const base = createEmptyCharacter();
    return { ...base, classId: classId(className), level, feats: [f], variantRules: { ...base.variantRules, freeArchetype }, ...extra } as Character;
};

/** Prova la triade: slot archetipo + FA spento = false; slot archetipo + FA acceso = true; slot di classe + FA spento = true. */
function checkTriad(read: (c: Character) => boolean, className: string, level: number, featId: string, extra: Partial<Character> = {}, featExtra: Partial<CharacterFeat> = {}) {
    expect(getFeats().some(f => f.id === featId || f.rawId === featId), `talento ${featId} nel dataset`).toBe(true);
    expect(read(build(className, level, feat(featId, level, 'archetype', featExtra), false, extra)), 'archetipo, FA spento').toBe(false);
    expect(read(build(className, level, feat(featId, level, 'archetype', featExtra), true, extra)), 'archetipo, FA acceso').toBe(true);
    expect(read(build(className, level, feat(featId, level, 'class', featExtra), false, extra)), 'slot di classe, FA spento').toBe(true);
}

describe('talenti attivi: residui (lotti 3, 4a, 4b)', () => {
    it('Necromante: hasReachOfTheDead', () => {
        checkTriad(hasReachOfTheDead, 'Necromancer', 4, 'reach-of-the-dead');
    });

    it('Chierico: promemoria dei talenti (Cast Down)', () => {
        checkTriad(c => getClericFeatReminders(c).some(r => r.id === 'cast-down'), 'Cleric', 4, 'cast-down');
    });

    it('Chierico: Sincretismo (seconda divinità)', () => {
        const deity = getDeities()[0];
        checkTriad(c => getSyncretismPicks(c).length > 0, 'Cleric', 4, 'syncretism', {}, { choices: [deity.id, 'favored-weapon'] });
    });

    it('Chierico: Deadly Simplicity', () => {
        checkTriad(hasDeadlySimplicity, 'Cleric', 4, 'deadly-simplicity');
    });

    it('Druido: Untamed Form (hasFeatSlug di Forma Selvaggia)', () => {
        checkTriad(hasUntamedForm, 'Druid', 4, 'untamed-form');
    });

    it('Alchimista: Alchemical Familiar', () => {
        checkTriad(hasAlchemicalFamiliar, 'Alchemist', 4, 'alchemical-familiar');
    });

    it('Alchimista: Alchemical Familiar preso a un livello sopra quello corrente non ha effetto (slot di classe, FA acceso)', () => {
        expect(hasAlchemicalFamiliar(build('Alchemist', 2, feat('alchemical-familiar', 4, 'class'), true))).toBe(false);
        expect(hasAlchemicalFamiliar(build('Alchemist', 4, feat('alchemical-familiar', 4, 'class'), true))).toBe(true);
    });

    it('Alchimista: gittata delle bombe con Far Lobber (30 piedi, altrimenti 20)', () => {
        checkTriad(c => getBombRangeIncrement(c) === 30, 'Alchemist', 4, 'far-lobber');
    });

    it('Alchimista: Far Lobber preso a un livello sopra quello corrente non cambia la gittata (20)', () => {
        expect(getBombRangeIncrement(build('Alchemist', 1, feat('far-lobber', 2, 'class'), true))).toBe(20);
        expect(getBombRangeIncrement(build('Alchemist', 2, feat('far-lobber', 2, 'class'), true))).toBe(30);
    });

    it('Barbaro: hasBarbarianFeat', () => {
        checkTriad(c => hasBarbarianFeat(c, 'sudden-charge'), 'Barbarian', 4, 'sudden-charge');
    });

    it('Barbaro (Furia): una copia scelta a mano in slot archetipo inattivo non blocca la concessione dell\'istinto', () => {
        const extra = { classSpecializationId: 'instinct_fury', barbarianInstinctChoice: { furyFeat: 'sudden-charge' } } as Partial<Character>;
        const granted = (c: Character) => (c.feats ?? []).filter(f => f.grantedBy === FURY_INSTINCT_GRANT).length;
        const off = build('Barbarian', 4, feat('sudden-charge', 1, 'archetype'), false, extra);
        const on = build('Barbarian', 4, feat('sudden-charge', 1, 'archetype'), true, extra);
        const classSlot = build('Barbarian', 4, feat('sudden-charge', 1, 'class'), false, extra);
        expect(granted(ensureFuryBonusFeat(off)), 'FA spento: la copia è inattiva, la concessione serve').toBe(1);
        expect(granted(ensureFuryBonusFeat(on)), 'FA acceso: la copia è attiva, niente concessione').toBe(0);
        expect(granted(ensureFuryBonusFeat(classSlot)), 'slot di classe: copia attiva, niente concessione').toBe(0);
    });

    it('Barbaro (Furia): copia a mano presa a un livello sopra quello corrente non fa sparire la concessione; raggiunto il livello niente doppione', () => {
        const extra = { classSpecializationId: 'instinct_fury', barbarianInstinctChoice: { furyFeat: 'sudden-charge' } } as Partial<Character>;
        const granted = (c: Character) => (c.feats ?? []).filter(f => f.grantedBy === FURY_INSTINCT_GRANT).length;
        const copyL2 = feat('sudden-charge', 2, 'class');
        expect(granted(ensureFuryBonusFeat(build('Barbarian', 1, copyL2, true, extra))), 'PG L1, copia L2: la concessione serve').toBe(1);
        expect(granted(ensureFuryBonusFeat(build('Barbarian', 2, copyL2, true, extra))), 'PG L2, copia L2: niente doppione').toBe(0);
    });

    it('Esemplare: massimo di ikon (4 con Additional Ikon attivo, altrimenti 3)', () => {
        checkTriad(c => getMaxIkons(c) === 4, 'Exemplar', 8, 'additional-ikon');
    });
});

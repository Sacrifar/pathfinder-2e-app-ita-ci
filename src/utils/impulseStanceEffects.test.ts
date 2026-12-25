import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEffectByName } from '../data/effectLibrary';
import { createActiveEffect, defaultEffectRank } from './effectInstances';
import { activateEffect } from './effectActivation';
import { collectSituationalEffects } from './situationalEffects';
import { isToggleOn } from './situationalToggles';
import {
    IMPULSE_STANCE_TOGGLE_ATOMS,
    findActiveImpulseEffect,
    getImpulseLibraryEffectName,
    isImpulseStanceOn,
    setImpulseStance,
    toggleImpulseLibraryEffect,
} from './impulseStanceEffects';

// Lotto 2 volo (impulsi, UI): la logica che il pannello impulsi usa è qui, senza DOM (non c'è jsdom).
//  - Crowned in Tempest's Fury / Furnace Form: la casella legge e scrive la spunta del pannello situazionale (activeToggles).
//  - Cyclonic Ascent: bottone «Attiva effetto» = effetto di libreria acceso/spento come dal pannello effetti.

const kineticist = getClassIdByName('Kineticist')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const featEntry = (name: string, level: number) => {
    const feat = getFeats().find(f => f.name === name);
    if (!feat) throw new Error(`feat ${name} missing`);
    return { featId: feat.rawId ?? feat.id, level, source: 'class', intBonusSkills: {} } as unknown as Character['feats'][number];
};
const build = (level: number, feats: Array<[string, number]> = [], extra: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: kineticist, ancestryId: human, level,
        feats: feats.map(([n, l]) => featEntry(n, l)), ...extra,
    } as Character);

describe('caselle di postura dell\'impulso = spunta del pannello situazionale', () => {
    it('gli atomi sono quelli che le regole di volo leggono', () => {
        expect(IMPULSE_STANCE_TOGGLE_ATOMS.tempestFury).toBe('self:effect:crowned-in-tempests-fury');
        expect(IMPULSE_STANCE_TOGGLE_ATOMS.furnaceForm).toBe('self:effect:furnace-form');
    });

    it('Crowned in Tempest\'s Fury: set → riletta da isToggleOn e da isImpulseStanceOn; set a falso la toglie', () => {
        const c = build(18, [['Crowned in Tempest\'s Fury', 18]]);
        expect(isImpulseStanceOn(c, 'tempestFury')).toBe(false);
        const on = setImpulseStance(c, 'tempestFury', true);
        expect(on.activeToggles).toContain('self:effect:crowned-in-tempests-fury');
        expect(isToggleOn(on, 'self:effect:crowned-in-tempests-fury')).toBe(true);
        expect(isImpulseStanceOn(on, 'tempestFury')).toBe(true);
        // la spunta del pannello situazionale e quella dell'impulso sono la stessa: se le regole di volo (altro lotto) creano la riga, è accesa
        const row = collectSituationalEffects(on).groups.find(g => g.toggle === 'self:effect:crowned-in-tempests-fury');
        if (row) expect(row.on).toBe(true);
        const off = setImpulseStance(on, 'tempestFury', false);
        expect(isImpulseStanceOn(off, 'tempestFury')).toBe(false);
        expect(off.activeToggles ?? []).not.toContain('self:effect:crowned-in-tempests-fury');
    });

    it('Furnace Form: set/riletta, e dopo un «ricarico» (JSON del personaggio) la spunta resta', () => {
        const c = build(12, [['Furnace Form', 12]]);
        const on = setImpulseStance(c, 'furnaceForm', true);
        expect(isImpulseStanceOn(on, 'furnaceForm')).toBe(true);
        const reloaded = JSON.parse(JSON.stringify(on)) as Character;
        expect(isImpulseStanceOn(reloaded, 'furnaceForm')).toBe(true);
        expect(isImpulseStanceOn(reloaded, 'tempestFury')).toBe(false);
    });

    it('le due caselle sono indipendenti', () => {
        const c = setImpulseStance(build(18), 'tempestFury', true);
        expect(isImpulseStanceOn(c, 'furnaceForm')).toBe(false);
        expect(isImpulseStanceOn(setImpulseStance(c, 'furnaceForm', true), 'tempestFury')).toBe(true);
    });
});

describe('Cyclonic Ascent: bottone «Attiva effetto» sulla card dell\'impulso', () => {
    it('il bottone esiste solo per l\'impulso con un effetto in libreria', () => {
        expect(getImpulseLibraryEffectName('Cyclonic Ascent')).toBe('Cyclonic Ascent');
        expect(getImpulseLibraryEffectName('Four Winds')).toBeUndefined();
    });

    it('primo clic: l\'effetto è in activeEffects e il volo = max(30, terra); secondo clic lo toglie', () => {
        const c = build(8, [['Cyclonic Ascent', 8]]);
        expect(c.speed.land).toBe(25);
        expect(findActiveImpulseEffect(c, 'Cyclonic Ascent')).toBeUndefined();
        const on = toggleImpulseLibraryEffect(c, 'Cyclonic Ascent', 'inst-1');
        const def = getEffectByName('Cyclonic Ascent')!;
        expect(on.activeEffects?.some(e => e.effectId === def.id)).toBe(true);
        expect(findActiveImpulseEffect(on, 'Cyclonic Ascent')?.id).toBe('inst-1');
        expect(on.speed.fly).toBe(30);
        const off = toggleImpulseLibraryEffect(on, 'Cyclonic Ascent', 'inst-2');
        expect(findActiveImpulseEffect(off, 'Cyclonic Ascent')).toBeUndefined();
        expect(off.activeEffects ?? []).toHaveLength(0);
        expect(off.speed.fly ?? 0).toBe(0);
    });

    it('con Velocità di terra 35 il volo è 35 (il maggiore tra terra e 9 m)', () => {
        const elf = ancestries.find(a => a.name === 'Elf')!.id;
        const cheetah = getEffectByName("Cheetah's Elixir (Lesser)")!;
        const fast = build(8, [['Cyclonic Ascent', 8]], {
            ancestryId: elf,
            activeEffects: [createActiveEffect(cheetah, 'cheetah', { rank: defaultEffectRank(cheetah) })],
        });
        expect(fast.speed.land).toBe(35);
        expect(toggleImpulseLibraryEffect(fast, 'Cyclonic Ascent', 'inst-1').speed.fly).toBe(35);
    });

    it('un effetto acceso dal pannello effetti è riconosciuto dal bottone (lo stesso effetto, non un duplicato) e il clic lo spegne', () => {
        const def = getEffectByName('Cyclonic Ascent')!;
        const c = recalculateCharacter(activateEffect(build(8, [['Cyclonic Ascent', 8]]), createActiveEffect(def, 'from-panel', { rank: defaultEffectRank(def) })));
        expect(findActiveImpulseEffect(c, 'Cyclonic Ascent')?.id).toBe('from-panel');
        expect(toggleImpulseLibraryEffect(c, 'Cyclonic Ascent', 'x').activeEffects ?? []).toHaveLength(0);
    });
});

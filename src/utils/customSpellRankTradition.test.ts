import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import type { CustomEffect, CustomFeat } from '../types/customPack';
import { classes } from '../data';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { resetCustomPackCache, setCustomPack, emptyCustomPack } from './customPack';
import { getInnateEntryStats } from './innateSpellStats';
import { checkPrerequisites } from './prereqValidator';
import { getSpellSources, getTraditionProficiency } from './spellSources';

// SR19 punto 1 (lotto 4 di SR7): prerequisiti e effetti custom sui gradi degli incantesimi, per fonte.
// Decisione: «expert in spell DCs» legge il MASSIMO fra le fonti; un effetto custom con una tradizione (campo `name`) agisce su quella
// tradizione, senza tradizione sul blocco come prima.

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const cf = (name: string, level: number, source: 'class' | 'ancestry' | 'archetype' = 'class') => ({ featId: feat(name).id, level, source, slotType: source });
const blessed = () => cf('Blessed One Dedication', 2, 'archetype');
const efreeti = () => cf('Efreeti Magic', 1, 'ancestry');
const jewel = () => {
    const j = feat('Awakened Jewel');
    return { featId: j.rawId || j.id, level: 1, source: 'ancestry' as const, choices: [spellId('Detect Magic')], choiceMap: { spell: spellId('Detect Magic') } };
};
const customFeatEntry = { featId: 'custom:test-feat', level: 1, source: 'general' as const };
const mk = (className: string, level: number, feats: unknown[]): Character => ({
    // Free Archetype on: Blessed One is hand-picked in an archetype slot (inactive while it is off)
    ...createEmptyCharacter(), variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true }, classId: classes.find(c => c.name === className)!.id, level, feats,
}) as unknown as Character;
const withEffects = (effects: CustomEffect[]) => {
    const f: CustomFeat = { id: 'custom:test-feat', name: 'Test Feat', description: '', traits: ['general'], effects, actionType: 'passive', level: 1, timesTakable: 1, requirements: [] };
    setCustomPack({ ...emptyCustomPack(), feats: [f] });
};
const check = (prereq: string, c: Character) => checkPrerequisites({ level: 1, prerequisites: [prereq] }, c).met;
const byTrad = (c: Character, t: string) => getSpellSources(c).filter(s => s.tradition === t);

beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
    resetCustomPackCache();
});
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

describe('SR19 punto 1: prerequisito «expert in spell DCs» = massimo fra le fonti', () => {
    it('Guerriero 12 + Blessed One + Efreeti Magic: soddisfatto (innato esperto), e il focus divino prende la stessa base (esperto, statistica unica, 2026-11-19)', () => {
        const c = recalculateCharacter(mk('Fighter', 12, [blessed(), efreeti()]));
        expect(check('expert in spell DCs', c)).toBe(true);
        expect(check('expert in spell attack rolls', c)).toBe(true);
        expect(getTraditionProficiency(c, 'divine')).toBe('expert');
        expect(getTraditionProficiency(c, 'arcane')).toBe('expert');
    });

    it('Guerriero 12 con il solo Blessed One (tutto addestrato): non soddisfatto; «trained in spell DCs» sì', () => {
        const c = recalculateCharacter(mk('Fighter', 12, [blessed()]));
        expect(check('expert in spell DCs', c)).toBe(false);
        expect(check('trained in spell DCs', c)).toBe(true);
    });
});

describe('SR19 punto 1: effetto custom su spell-attack / spell-dc con tradizione', () => {
    it('«esperto negli incantesimi occulti»: alza le fonti occulte (innato) e il suo grado di tiro, non le divine né il blocco neutro', () => {
        withEffects([{ kind: 'set-proficiency', category: 'spell-dc', name: 'occult', rank: 'expert' }]);
        const base = recalculateCharacter(mk('Fighter', 5, [blessed(), jewel()]));
        const c = recalculateCharacter(mk('Fighter', 5, [blessed(), jewel(), customFeatEntry]));
        expect(byTrad(base, 'occult').map(s => s.proficiency)).toEqual(['trained']);
        expect(byTrad(c, 'occult').map(s => s.proficiency)).toEqual(['expert']);
        expect(byTrad(c, 'divine').map(s => s.proficiency)).toEqual(['trained']);
        expect(getInnateEntryStats(c, { tradition: 'occult' }).proficiency).toBe('expert');
        expect(getInnateEntryStats(c, { tradition: 'divine' }).proficiency).toBe('trained');
        expect(c.spellcasting?.proficiency).toBe('trained'); // il blocco neutro non è toccato
        expect(check('expert in spell DCs', c)).toBe(true);   // massimo fra le fonti
        expect(check('expert in spell DCs', base)).toBe(false);
    });

    it('senza tradizione l\'effetto agisce sul blocco come prima (Guerriero + Blessed One: blocco esperto)', () => {
        withEffects([{ kind: 'set-proficiency', category: 'spell-attack', rank: 'expert' }]);
        const c = recalculateCharacter(mk('Fighter', 5, [blessed(), customFeatEntry]));
        expect(c.spellcasting?.proficiency).toBe('expert');
    });

    it('incantatore di classe: l\'effetto con la sua tradizione alza il blocco e la fonte di classe, quello di un\'altra tradizione no', () => {
        const wizardBlock = (tradition: string) => {
            withEffects([{ kind: 'set-proficiency', category: 'spell-dc', name: tradition, rank: 'expert' }]);
            const base = mk('Wizard', 5, [customFeatEntry]);
            const c = recalculateCharacter({
                ...base,
                spellcasting: { tradition: 'arcane', keyAbility: 'int', proficiency: 'trained', spellcastingType: 'prepared', spellSlots: { 1: { max: 3, used: 0 } }, knownSpells: [], focusPool: { current: 0, max: 0 } },
            } as unknown as Character);
            return c;
        };
        const arcane = wizardBlock('arcane');
        expect(arcane.spellcasting?.proficiency).toBe('expert');
        expect(getSpellSources(arcane).find(s => s.kind === 'class')?.proficiency).toBe('expert');
        const primal = wizardBlock('primal');
        expect(primal.spellcasting?.proficiency).toBe('trained');
        expect(getSpellSources(primal).find(s => s.kind === 'class')?.proficiency).toBe('trained');
    });
});

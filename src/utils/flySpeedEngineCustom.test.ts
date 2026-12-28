import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import type { CustomEffect, CustomFeat } from '../types/customPack';
import { getClassIdByName } from '../data/classSpecializations';
import { ancestries } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { effectNameIt, getEffectByName } from '../data/effectLibrary';
import { getSuggestedEffects } from './effectSuggestions';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';
import { resetCustomPackCache, setCustomPack, emptyCustomPack } from './customPack';

// Velocita derivata dalla terra con il Custom Pack: la fonte si sceglie DOPO il bonus (Foundry: formula sulla terra base
// + modificatori della terra e propri una volta sola; fonte fissa = valore + propri).
function feat(effects: CustomEffect[]): CustomFeat {
    return { id: 'custom:test-feat', name: 'Test Feat', description: '', traits: ['general'], effects, actionType: 'passive', level: 1, timesTakable: 1, requirements: [] };
}
const fighter = (): Character => {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Fighter')!;
    c.level = 5;
    c.ancestryId = ancestries.find(a => a.name === 'Human')?.id ?? '';
    c.feats = [{ featId: 'custom:test-feat', level: 1, source: 'general' }];
    return c;
};
const pack = (effects: CustomEffect[]) => setCustomPack({ ...emptyCustomPack(), feats: [feat(effects)] });
const calc = () => recalculateCharacter(fighter());

beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
    resetCustomPackCache();
});
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

describe('Custom Pack: Velocita di volo fissa o derivata dalla terra', () => {
    it('volo = terra con +10 stato alla terra: volo = terra (niente doppio bonus)', () => {
        pack([{ kind: 'bonus', target: 'speed', bonusType: 'status', value: 10 }, { kind: 'speed', move: 'fly', value: 'land' }]);
        const c = calc();
        expect(c.speed.land).toBe(35);
        expect(c.speed.fly).toBe(35);
    });
    it('volo fisso 30 contro volo = terra: si confrontano dopo il bonus (terra 25 + 10 stato → 35, non 30)', () => {
        pack([{ kind: 'bonus', target: 'speed', bonusType: 'status', value: 10 }, { kind: 'speed', move: 'fly', value: 30 }, { kind: 'speed', move: 'fly', value: 'land' }]);
        expect(calc().speed.fly).toBe(35);
    });
    // Arcane Propulsion (Automaton, 9°): il volo permanente = Velocita e' il Potenziamento del talento ("fly whenever you want"); senza
    // Potenziamento resta il volo base una volta al giorno per 5 minuti (Effect: Arcane Propulsion, nella libreria effetti, da accendere).
    // Il Potenziamento di un talento di 9° si ottiene SOLO con Greater Augmentation (17°): la sua lista `enhancements.greater` ha i talenti
    // di 1°/5°/9°/13°; Lesser Augmentation (9°) pesca solo da `enhancements.lesser` (talenti di 1°/5°). Dal B601 (d6b4e544f) l'atomo
    // `enhancement:arcane-propulsion` e' vero solo se il Potenziamento e' scelto e FALSO altrimenti (mai condizionale).
    // Greater Augmentation: ChoiceSet 0 = lista greater, 1 = lista lesser (se si sceglie lesser-augmentation), poi le sotto-scelte.
    const augmentation = (name: 'Lesser Augmentation' | 'Greater Augmentation', level: number, choices: string[]) => {
        const f = getFeats().find(x => x.name === name)!;
        return { featId: f.rawId || f.id, level, source: 'ancestry', choices };
    };
    const propulsion = (augmentation_: ReturnType<typeof augmentation> | null, extra: Partial<Character> = {}) => {
        pack([{ kind: 'bonus', target: 'speed', bonusType: 'status', value: 10 }]);
        return recalculateCharacter({
            ...fighter(), ancestryId: ancestries.find(a => a.name === 'Automaton')!.id,
            feats: [
                { featId: 'custom:test-feat', level: 1, source: 'general' },
                { featId: 'arcane-propulsion', level: 9, source: 'ancestry' },
                ...(augmentation_ ? [augmentation_] : []),
            ],
            level: 17, ...extra,
        } as Character);
    };
    it('Arcane Propulsion con il Potenziamento scelto da Greater Augmentation: volo = terra con bonus (35), attivo e non condizionale', () => {
        const c = propulsion(augmentation('Greater Augmentation', 17, ['arcane-propulsion', '', '', '', '']));
        expect(c.speed.land).toBe(35);
        expect(c.speed.fly).toBe(c.speed.land);
        expect((c.conditionalSpeeds ?? []).find(s => s.type === 'fly')).toBeUndefined();
    });
    it('Greater Augmentation senza la scelta: nessun volo sempre attivo e nessuna voce condizionale (B601)', () => {
        const c = propulsion(augmentation('Greater Augmentation', 17, []));
        expect(c.speed.fly).toBeUndefined();
        expect((c.conditionalSpeeds ?? []).find(s => s.type === 'fly')).toBeUndefined();
    });
    it('Lesser Augmentation non puo dare il Potenziamento di un talento di 9°: la scelta dalla lista sbagliata e ignorata', () => {
        const c = propulsion(augmentation('Lesser Augmentation', 9, ['arcane-propulsion', '', '']), { level: 9 });
        expect(c.speed.fly).toBeUndefined();
        expect((c.conditionalSpeeds ?? []).find(s => s.type === 'fly')).toBeUndefined();
    });
    it('Arcane Propulsion senza Potenziamento: volo solo con l\'effetto "Arcane Propulsion" acceso (5 minuti), uguale alla terra con bonus (35)', () => {
        const def = getEffectByName('Arcane Propulsion')!;
        expect(def).toBeDefined();
        const off = propulsion(null);
        expect(off.speed.fly).toBeUndefined();
        const on = propulsion(null, { activeEffects: [createActiveEffect(def, 'inst-propulsion', { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) })] });
        expect(on.speed.land).toBe(35);
        expect(on.speed.fly).toBe(35); // 35, non 45: il bonus alla terra non si conta due volte
        // proposto solo a chi ha il talento, con nome italiano
        expect(getSuggestedEffects(off).map(s => s.def.name)).toContain('Arcane Propulsion');
        expect(getSuggestedEffects({ ...off, feats: off.feats.filter(f => f.featId !== 'arcane-propulsion') }).map(s => s.def.name)).not.toContain('Arcane Propulsion');
        expect(effectNameIt(def)).toBe('Propulsione Arcana');
    });
    it('senza bonus: il volo fisso 30 batte la terra 25', () => {
        pack([{ kind: 'speed', move: 'fly', value: 30 }, { kind: 'speed', move: 'fly', value: 'land' }]);
        expect(calc().speed.fly).toBe(30);
    });
});

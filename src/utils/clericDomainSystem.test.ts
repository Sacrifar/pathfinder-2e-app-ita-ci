import { describe, it, expect } from 'vitest';
import { DOMAINS, ensureWarpriestFeats } from './clericDomainSystem';
import { getFeatById, getSpells } from '../data';
import { getOwnedFeatIds } from './heritageFeatChoices';
import { checkSlotFeatPrerequisites, featLevelFor, getPrerequisiteCharacter, getSlotFeats, isSlotFeatSelectable } from './featOffers';
import { applyFeatSelection, withoutFeatEntries } from './featSelection';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getCharacterActions } from './characterActions';
import { getEffectiveFeats, getFeatsInPlay } from './featSlotUsage';
import { getPrintActions } from './printActions';
import { getFeatsByLevel } from './printLevels';
import { prepareCharacterUpdate } from './characterUpdate';
import { prepareStoredCharacter } from './prepareStoredCharacter';

describe('cleric domain table', () => {
    const spells = getSpells();
    const byId = new Map(spells.map(s => [s.id, s]));

    it('every domain initial/advanced spell id resolves to an existing focus spell', () => {
        for (const [id, d] of Object.entries(DOMAINS)) {
            const initial = byId.get(d.initialSpellId);
            const advanced = byId.get(d.advancedSpellId ?? '');
            expect(initial, `${id} initial`).toBeDefined();
            expect(advanced, `${id} advanced`).toBeDefined();
            expect(initial!.traits).toContain('focus');
            expect(advanced!.traits).toContain('focus');
        }
    });

    it('air, fire, healing resolve to the Player Core spells', () => {
        const name = (id?: string) => byId.get(id ?? '')?.name;
        expect(name(DOMAINS.air.initialSpellId)).toBe('Pushing Gust');
        expect(name(DOMAINS.air.advancedSpellId)).toBe('Disperse into Air');
        expect(name(DOMAINS.fire.initialSpellId)).toBe('Fire Ray');
        expect(name(DOMAINS.fire.advancedSpellId)).toBe('Flame Barrier');
        expect(name(DOMAINS.healing.initialSpellId)).toBe("Healer's Blessing");
        expect(name(DOMAINS.healing.advancedSpellId)).toBe('Rebuke Death');
    });

    it('has Italian names for all domains', () => {
        for (const d of Object.values(DOMAINS)) expect(d.nameIt).not.toMatch(/^\?\?/);
    });
});

// Moderate Creed (9th level): "You gain Reactive Strike as a cleric feat." The grant arrives at level 9, not before (builder invariant);
// Initial Creed (1st level) grants Deadly Simplicity at level 1.
describe('Battle Creed: Reactive Strike concesso al livello 9', () => {
    const battleCreed = (level: number): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level, classSpecializationId: 'doctrine_battle_creed', deityId: 'deity-pharasma',
    } as Character);
    const reactive = (c: Character) => c.feats.filter(f => f.grantedBy === 'doctrine:battle-creed:reactive-strike');
    const barbarian = getClassIdByName('Barbarian')!;
    const dual = (clericFirst: boolean) => {
        const c = battleCreed(8);
        return prepareCharacterUpdate({ ...c, variantRules: { ...c.variantRules, dualClass: true },
            classId: clericFirst ? c.classId : barbarian, secondaryClassId: clericFirst ? barbarian : c.classId,
            classSpecializationId: clericFirst ? c.classSpecializationId : undefined,
            secondaryClassSpecializationId: clericFirst ? undefined : c.classSpecializationId });
    };
    const at = (c: Character, level: number) => prepareCharacterUpdate({ ...c, level });
    const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
    const strike = getFeatById('reactive-strike')!;
    const canPick = (c: Character, level: 6 | 8) => {
        const options = { archetypeOnly: level === 8, classId: level === 6 ? barbarian : undefined };
        const [feat] = getSlotFeats([strike], { character: c, level, category: 'class', ...options });
        expect(feat?.id).toBe(strike.id);
        const { met } = checkSlotFeatPrerequisites(feat, c, getPrerequisiteCharacter(c, level)!, options);
        expect(met).toBe(true);
        const ownedFeatIds = getOwnedFeatIds(c);
        expect.soft(ownedFeatIds.has(strike.id)).toBe(false);
        expect.soft(isSlotFeatSelectable(feat, { ownedFeatIds, prerequisitesMet: met,
            aboveSlotLevel: featLevelFor(c, feat, options.archetypeOnly) > level })).toBe(true);
    };

    it('Barbaro con Chierico secondario, 8 → 9 → 8 → riapertura → 9 conserva la concessione senza prenotare il 6°', () => {
        const start = dual(false);
        canPick(start, 6);
        const high = at(start, 9);
        const down = at(high, 8);
        const open = reopen(down);
        for (const c of [high, down, open, at(open, 9)]) {
            const index = c.feats.findIndex(f => f.grantedBy === 'second-class:doctrine:battle-creed:reactive-strike');
            expect(index).toBeGreaterThanOrEqual(0);
            expect(c.feats[index]).toEqual(high.feats[index]);
            const count = c.level === 9 ? 1 : 0;
            expect(getCharacterActions(c, 'en').filter(a => a.name === strike.name)).toHaveLength(count);
            const rows = getFeatsByLevel(c, 'en');
            expect.soft(rows.flatMap(r => r.freeFeats).filter(n => n === strike.name)).toHaveLength(count);
            expect.soft(rows.flatMap(r => r.plannedFreeFeats ?? [])).not.toContain(strike.name);
            if (!count) canPick(c, 6);
            else expect(getOwnedFeatIds(c).has(strike.id)).toBe(true);
        }
    });

    it('Marshal con Archetipo Gratuito può ancora scegliere Colpo Reattivo all’8° dopo il 9°', () => {
        const c = battleCreed(8);
        const start = prepareCharacterUpdate({ ...c, variantRules: { ...c.variantRules, freeArchetype: true },
            manualSkillTraining: ['Diplomacy'], feats: [
                { featId: 'battle-harbinger-dedication', source: 'class', slotType: 'class', level: 2 },
                { featId: 'tandem-onslaught', source: 'class', slotType: 'class', level: 4 },
                { featId: 'aura-enhancement', source: 'class', slotType: 'archetype', level: 4 },
                { featId: 'marshal-dedication', source: 'class', slotType: 'archetype', level: 6 },
            ] });
        canPick(start, 8);
        canPick(at(at(start, 9), 8), 8);
    });

    it('Chierico con Barbaro secondario può riaddestrare il 6° dopo il 20°', () => {
        const pick = (c: Character) => applyFeatSelection(c, { feat: strike, source: 'class', slotType: 'secondClass', level: 6 }, 0)!;
        const picked = pick(at(dual(true), 6));
        const high = at(picked, 9);
        const copies = (c: Character) => c.feats.filter(f => getFeatById(f.featId)?.id === strike.id);
        expect(copies(high).map(f => f.level)).toEqual([6, 9]);
        expect(getCharacterActions(high, 'en').filter(a => a.name === strike.name)).toHaveLength(1);
        const low = at(at(high, 20), 6);
        expect(getOwnedFeatIds(low).has(strike.id)).toBe(true);
        const empty = prepareCharacterUpdate(withoutFeatEntries(low, copies(low).filter(f => f.level === 6)));
        expect(reactive(empty)).toHaveLength(1);
        canPick(empty, 6);
        const back = at(pick(empty), 9);
        expect(copies(back).map(f => f.level).sort()).toEqual([6, 9]);
        expect(getCharacterActions(back, 'en').filter(a => a.name === strike.name)).toHaveLength(1);
    });

    it('una scelta futura e le altre concessioni future restano prenotate e visibili nella stampa', () => {
        const c = dual(false);
        const planned: Character = { ...c, level: 5, feats: [...c.feats,
            { featId: strike.rawId!, level: 6, source: 'class', slotType: 'class' },
            { featId: 'fleet', level: 9, source: 'bonus', grantedBy: 'second-class:general-training' },
        ] };
        const owned = getOwnedFeatIds(planned);
        expect(owned.has(strike.id)).toBe(true);
        expect(owned.has('fleet')).toBe(true);
        const rows = getFeatsByLevel(planned, 'en');
        expect(rows.flatMap(r => r.plannedFreeFeats ?? [])).toContain('Fleet');
        expect(rows.flatMap(r => r.slots).some(s => s.planned && s.name === strike.name)).toBe(true);
    });

    it('a livello 8 non c\'e\'; a livello 9 c\'e\' con livello 9', () => {
        expect(reactive(ensureWarpriestFeats(battleCreed(8), true))).toHaveLength(0);
        expect(reactive(ensureWarpriestFeats(battleCreed(9), true)).map(f => [f.featId, f.level])).toEqual([['reactive-strike', 9]]);
    });

    it('9 → 8 → 9 conserva Colpo Reattivo al suo posto ma spegne azioni, reazioni, stampa e conteggi', () => {
        const at9 = prepareCharacterUpdate(battleCreed(9));
        expect(ensureWarpriestFeats(at9, true)).toBe(at9);
        const start = prepareCharacterUpdate({ ...at9, feats: [...at9.feats, { featId: 'fleet', level: 7, source: 'general', slotType: 'general' }] });
        const check = (c: Character, count: number) => {
            expect.soft(reactive(c)).toHaveLength(1);
            expect.soft(c.feats).toEqual(start.feats);
            for (const list of [getFeatsInPlay(c), getEffectiveFeats(c)])
                expect(list.filter(f => f.featId === 'reactive-strike')).toHaveLength(count);
            for (const list of [getCharacterActions(c, 'en'), getPrintActions(c, 'en')]) {
                const strikes = list.filter(a => a.name === 'Reactive Strike');
                expect(strikes).toHaveLength(count);
                expect(strikes.filter(a => a.cost === 'reaction')).toHaveLength(count);
            }
            const rows = getFeatsByLevel(c, 'en');
            expect.soft(rows.flatMap(r => r.freeFeats).filter(n => n === 'Reactive Strike')).toHaveLength(count);
        };
        check(start, 1);
        const down = prepareCharacterUpdate({ ...start, level: 8 });
        check(down, 0);
        const open = prepareStoredCharacter(JSON.parse(JSON.stringify(down)));
        check(open, 0);
        check(prepareCharacterUpdate({ ...open, level: 9 }), 1);
        expect(reactive(prepareCharacterUpdate({ ...open, classSpecializationId: 'doctrine_warpriest' }))).toHaveLength(0);
    });

    it('la stampa dei livelli non anticipa la concessione dormiente', () => {
        const c = { ...ensureWarpriestFeats(battleCreed(9), true), level: 8 };
        expect(getFeatsByLevel(c, 'en').flatMap(r => r.freeFeats)).not.toContain('Reactive Strike');
    });

    it('Deadly Simplicity dell\'Initial Creed resta a livello 1 anche a livello 1', () => {
        const out = ensureWarpriestFeats(battleCreed(1), true);
        expect(out.feats.filter(f => f.grantedBy === 'doctrine:battle-creed:deadly-simplicity').map(f => [f.featId, f.level])).toEqual([['deadly-simplicity', 1]]);
        expect(reactive(out)).toHaveLength(0);
    });
});

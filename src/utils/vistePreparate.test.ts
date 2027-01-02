/**
 * Le viste che calcolano gradi o caratteristiche fuori da recalculateCharacter partono dagli stessi talenti validi del ricalcolo
 * (correttivo 5 della #824, R15-R17): un talento della stirpe di prima resta salvato, non conta, e torna attivo con la sua stirpe.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ancestries } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import type { CustomFeat } from '../types/customPack';
import { previewBoostScores, previewLevelUpBoostScores } from './boostActions';
import { getSkillProficienciesBeforeIncrease, recalculateCharacter } from './characterRecalculator';
import { emptyCustomPack, resetCustomPackCache, setCustomPack } from './customPack';
import { getPrerequisiteCharacter } from './featOffers';
import { getIntBonusUnavailableSkills } from './intBonusSkills';
import { checkPrerequisites } from './prereqValidator';
import { getIncreasableSkills, getSkillTrainingOffer, isSkillAlreadyTrained } from './skillActions';

const ancestryId = (name: string) => ancestries.find(a => a.name === name)!.id;
const rank = (skills: Character['skills'], name: string) => skills.find(s => s.name === name)?.proficiency ?? 'untrained';
const build = (ancestry: string, className: string, extra: Partial<Character>) => recalculateCharacter({
    ...createEmptyCharacter(), ancestryId: ancestryId(ancestry), classId: getClassIdByName(className)!, ...extra,
} as Character);
const moveTo = (c: Character, ancestry: string) => recalculateCharacter({ ...c, ancestryId: ancestryId(ancestry) });
const ancestryFeat = (featId: string, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId, level: 1, source: 'ancestry', slotType: 'ancestry', ...extra });

beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
    resetCustomPackCache();
});
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

describe('viste con i talenti validi del ricalcolo', () => {
    it('R15: il grado permanente non riprende Natural Skill della stirpe di prima (Continual Recovery chiede Esperto)', () => {
        const recovery = getFeatById('continual-recovery')!;
        const meets = (c: Character) => checkPrerequisites(recovery, getPrerequisiteCharacter(c, 4)!).met;
        const human = build('Human', 'Thaumaturge', {
            level: 4, skillIncreases: { 3: 'Medicine' }, feats: [ancestryFeat('natural-skill', { choices: ['medicine', 'stealth'] })],
            thaumaturgeImplements: { implements: ['tome'], tomeSkills: ['Arcana', 'Medicine'], esotericaPool: 0 },
        });
        expect(rank(human.skills, 'Medicine')).toBe('expert');
        expect(meets(human)).toBe(true);
        const elf = moveTo(human, 'Elf');
        expect(rank(elf.skills, 'Medicine')).toBe('trained');
        expect(rank(getPrerequisiteCharacter(elf, 4)!.skills, 'Medicine')).toBe('trained');
        expect(meets(elf)).toBe(false);
        // il talento resta salvato, anche nella vista, e torna attivo con la sua stirpe
        expect(getPrerequisiteCharacter(elf, 4)!.feats.some(f => f.featId === 'natural-skill')).toBe(true);
        expect(meets(moveTo(elf, 'Human'))).toBe(true);
    });

    it('R16: l\'aumento di un livello futuro non conta Elven Lore della stirpe di prima', () => {
        const offered = (c: Character) => getIncreasableSkills(getSkillProficienciesBeforeIncrease(c, 5), 5).map(s => s.name);
        const elf = build('Elf', 'Fighter', { level: 1, skillIncreases: { 3: 'Arcana' }, feats: [ancestryFeat('elven-lore')] });
        // Elfo: Addestrato dal talento, Esperto dal 3°, il 5° non va oltre
        expect(rank(getSkillProficienciesBeforeIncrease(elf, 5), 'Arcana')).toBe('expert');
        expect(offered(elf)).not.toContain('Arcana');
        const human = moveTo(elf, 'Human');
        expect(human.feats.some(f => f.featId === 'elven-lore')).toBe(true);
        expect(rank(getSkillProficienciesBeforeIncrease(human, 5), 'Arcana')).toBe('trained');
        expect(offered(human)).toContain('Arcana');
        expect(offered(moveTo(human, 'Elf'))).not.toContain('Arcana');
    });

    it('R17: le anteprime degli aumenti non applicano il modificatore di un talento personalizzato della stirpe di prima', () => {
        const keen: CustomFeat = { id: 'custom:elf-might', name: 'Elf Might', description: '', traits: ['elf'], category: 'ancestry',
            effects: [{ kind: 'ability-modifier', ability: 'str', value: 1 }], actionType: 'passive', level: 1, timesTakable: 1, requirements: [] } as CustomFeat;
        setCustomPack({ ...emptyCustomPack(), feats: [keen] });
        const elf = build('Elf', 'Fighter', { level: 5, feats: [ancestryFeat(keen.id)],
            abilityBoosts: { ancestry: [], background: [], class: 'str', free: ['str', 'dex', 'con', 'wis'], levelUp: { 5: ['dex', 'con', 'wis', 'cha'] } } });
        const previews = (c: Character) => [
            previewBoostScores(c, c.abilityBoosts, { alternateAncestryBoosts: false, voluntaryFlaws: [] }).str,
            previewLevelUpBoostScores(c, 5, ['dex', 'con', 'wis', 'cha']).after.str,
        ];
        expect(elf.abilityScores.str).toBe(16);
        expect(previews(elf)).toEqual([16, 16]);
        const human = moveTo(elf, 'Human');
        expect(human.abilityScores.str).toBe(14);
        expect(previews(human)).toEqual([14, 14]);
        expect(human.feats.some(f => f.featId === keen.id)).toBe(true);
        expect(previews(moveTo(human, 'Elf'))).toEqual([16, 16]);
    });

    it('stessa causa: l\'addestramento del 1° e le scelte di Intelligenza non riservano le abilità di un talento invalido', () => {
        const elf = build('Elf', 'Fighter', { level: 5, feats: [ancestryFeat('elven-lore')] });
        const human = moveTo(elf, 'Human');
        const reserved = (c: Character) => [isSkillAlreadyTrained(getSkillTrainingOffer(c), 'Arcana', false), getIntBonusUnavailableSkills(c, 5).has('arcana')];
        expect(reserved(elf)).toEqual([true, true]);
        expect(reserved(human)).toEqual([false, false]);
        expect(reserved(moveTo(human, 'Elf'))).toEqual([true, true]);
    });

    it('stessa causa: un\'abilità addestrata da un talento personalizzato risulta occupata al 1° e per l\'Intelligenza', () => {
        const scholar: CustomFeat = { id: 'custom:scholar', name: 'Scholar', description: '', traits: ['elf'], category: 'ancestry',
            effects: [{ kind: 'trained-skill', skill: 'Occultism' }], actionType: 'passive', level: 1, timesTakable: 1, requirements: [] } as unknown as CustomFeat;
        setCustomPack({ ...emptyCustomPack(), feats: [scholar] });
        const elf = build('Elf', 'Fighter', { level: 5, feats: [ancestryFeat(scholar.id)] });
        expect(rank(elf.skills, 'Occultism')).toBe('trained');
        const reserved = (c: Character) => [isSkillAlreadyTrained(getSkillTrainingOffer(c), 'Occultism', false), getIntBonusUnavailableSkills(c, 5).has('occultism')];
        expect(reserved(elf)).toEqual([true, true]);
        expect(reserved(moveTo(elf, 'Human'))).toEqual([false, false]);
    });

    it('V4-1: al 1° un\'abilità già scelta con l\'Intelligenza di un livello dopo è occupata, anche se la addestra un aumento', () => {
        const c = build('Human', 'Fighter', { level: 5, skillIncreases: { 3: 'Arcana' }, intBonusSkills: { 5: ['Arcana'] },
            abilityBoosts: { ...createEmptyCharacter().abilityBoosts, levelUp: { 5: ['int', 'dex', 'con', 'wis'] } } });
        expect(isSkillAlreadyTrained(getSkillTrainingOffer(c), 'Arcana', false)).toBe(true);
        // una scelta a mano già salvata si può sempre togliere
        const picked = recalculateCharacter({ ...c, manualSkillTraining: ['Arcana'] });
        expect(isSkillAlreadyTrained(getSkillTrainingOffer(picked), 'Arcana', true)).toBe(false);
        // tolta la scelta di Intelligenza, resta solo l'aumento: di nuovo libera
        expect(isSkillAlreadyTrained(getSkillTrainingOffer(recalculateCharacter({ ...c, intBonusSkills: {} })), 'Arcana', false)).toBe(false);
    });
});

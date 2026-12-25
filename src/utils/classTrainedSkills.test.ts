import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, backgrounds } from '../data';
import { getClasses, classRankUpgradeSkills } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getClassTrainedSkills } from './classTrainedSkills';
import { getSkillTrainingSlots } from './skillTrainingSlots';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { applyBackgroundSelection, applyClassSpecializationSelection } from './characterSelections';

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const build = (className: string, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classId(className), level: 1, ...extra } as Character);
const prof = (c: Character, skill: string) => c.skills.find(s => s.name.toLowerCase() === skill)?.proficiency;

describe('classRankUpgradeSkills (regole ActiveEffectLike di classe)', () => {
    it('legge un upgrade fisso, con o senza predicato "not feature"', () => {
        expect(classRankUpgradeSkills([
            { key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.skills.nature.rank', predicate: [{ not: 'feature:vindicator' }], value: 1 },
            { key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.skills.arcana.rank', value: 1 },
        ])).toEqual({ nature: 'vindicator', arcana: '' });
    });
    it('ignora scelte (placeholder), Lore, override e predicati non capiti', () => {
        expect(classRankUpgradeSkills([
            { key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.skills.{item|flags.system.rulesSelections.fighterSkill}.rank', value: 1 },
            { key: 'ActiveEffectLike', mode: 'override', path: 'system.skills.warfare-lore', value: { rank: 1 } },
            { key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.skills.stealth.rank', predicate: ['self:level:3'], value: 1 },
        ])).toEqual({});
    });
});

describe('Ranger: Natura e Sopravvivenza addestrate dalla classe (B377)', () => {
    const ranger = () => getClasses().find(c => c.name === 'Ranger')!;

    it('il loader mette Natura tra le abilità di classe, con l\'eccezione Vindicator', () => {
        expect(ranger().trainedSkills.sort()).toEqual(['nature', 'survival']);
        expect(ranger().trainedSkillsUnlessFeature).toEqual({ nature: 'vindicator' });
    });

    it('un Ranger L1 non Vindicator ha Natura e Sopravvivenza addestrate', () => {
        const c = build('Ranger', { classSpecializationId: 'edge_precision' } as Partial<Character>);
        expect(prof(c, 'nature')).toBe('trained');
        expect(prof(c, 'survival')).toBe('trained');
        expect(prof(c, 'religion')).toBe('untrained');
        expect(getClassTrainedSkills(ranger(), c).sort()).toEqual(['nature', 'survival']);
    });

    it('anche prima di scegliere il Filo del cacciatore (nessuna specializzazione) Natura è addestrata', () => {
        expect(prof(build('Ranger'), 'nature')).toBe('trained');
    });

    it('un Ranger Vindicator ha Religione e Sopravvivenza, non Natura', () => {
        const c = build('Ranger', { classSpecializationId: 'edge_vindication' } as Partial<Character>);
        expect(prof(c, 'religion')).toBe('trained');
        expect(prof(c, 'survival')).toBe('trained');
        expect(prof(c, 'nature')).toBe('untrained');
        expect(getClassTrainedSkills(ranger(), c)).toEqual(['survival']);
    });

    it('le abilità libere sono 4 + Int, indipendenti da Natura (nessuna perdita né sovrapposizione)', () => {
        const normal = build('Ranger', { classSpecializationId: 'edge_precision' } as Partial<Character>);
        const vind = build('Ranger', { classSpecializationId: 'edge_vindication' } as Partial<Character>);
        const slotsNormal = getSkillTrainingSlots(normal);
        const slotsVind = getSkillTrainingSlots(vind);
        expect(slotsNormal.classSkillSlots).toBe(4);
        expect(slotsNormal.overlapSlots).toBe(0);
        expect(slotsVind.classSkillSlots).toBe(4);
        expect(slotsVind.overlapSlots).toBe(0);
    });

    it('Natura è già addestrata: un sfondo che la addestra dà uno slot di sovrapposizione (non Vindicator)', () => {
        const bg = backgrounds.find(b => b.trainedSkills.length === 1 && b.trainedSkills[0].toLowerCase() === 'nature');
        expect(bg).toBeDefined();
        const c = { ...createEmptyCharacter(), classId: classId('Ranger'), backgroundId: bg!.id, classSpecializationId: 'edge_precision' } as Character;
        expect(getSkillTrainingSlots(c).overlapSlots).toBe(1);
        expect(getSkillTrainingSlots({ ...c, classSpecializationId: 'edge_vindication' } as Character).overlapSlots).toBe(0);
    });
});

describe('Altre classi: nessun cambiamento', () => {
    it('il Guerriero non guadagna abilità fisse (la sua regola ha un segnaposto di scelta)', () => {
        const fighter = getClasses().find(c => c.name === 'Fighter')!;
        expect(fighter.trainedSkills).toEqual([]);
        expect(fighter.trainedSkillsUnlessFeature).toBeUndefined();
        const c = build('Fighter');
        expect(c.skills.filter(s => s.proficiency !== 'untrained').map(s => s.name)).toEqual([]);
    });

    it('solo il Ranger ha una abilità condizionata nei dati', () => {
        const conditioned = getClasses().filter(c => c.trainedSkillsUnlessFeature).map(c => c.name);
        expect(conditioned).toEqual(['Ranger']);
    });

    it('Commander e Runesmith mantengono le proprie abilità di classe', () => {
        expect(getClasses().find(c => c.name === 'Commander')!.trainedSkills).toEqual(['society']);
        expect(getClasses().find(c => c.name === 'Runesmith')!.trainedSkills).toEqual(['crafting']);
    });
});

describe('B377 giro 2: sovrapposizione sfondo/classe con le abilità effettive del PG', () => {
    const labels = { t: (key: string) => key, language: 'en' as const, getName: (entity: { name: string; nameIt?: string }) => entity.name };
    const natureBg = () => backgrounds.find(b => b.trainedSkills.length === 1 && b.trainedSkills[0].toLowerCase() === 'nature')!;
    const rangerWith = (edge: string, extra: Partial<Character> = {}): Character =>
        recalculateCharacter({
            ...createEmptyCharacter(), classId: classId('Ranger'), level: 1, backgroundId: natureBg().id,
            classSpecializationId: edge, ...extra,
        } as Character);
    const hasOverlapChoice = (c: Character) => getFeaturePlanChoices(c, labels).some(ch => ch.id === 'background-overlap');

    it('piano: Ranger non Vindicator con sfondo Natura ha la scelta di sovrapposizione, il Vindicator no', () => {
        expect(hasOverlapChoice(rangerWith('edge_precision'))).toBe(true);
        expect(hasOverlapChoice(rangerWith('edge_vindication'))).toBe(false);
    });

    it('ricalcolo: la scelta di sovrapposizione salvata non addestra nulla in più per un Vindicator', () => {
        const normal = rangerWith('edge_precision', { skillIncreases: { 0: 'arcana' } });
        expect(prof(normal, 'arcana')).toBe('trained');
        const vind = rangerWith('edge_vindication', { skillIncreases: { 0: 'arcana' } });
        expect(prof(vind, 'arcana')).toBe('untrained');
        // lo sfondo addestra Natura (nessun doppione con la classe): resta addestrata dallo sfondo
        expect(prof(vind, 'nature')).toBe('trained');
        // Vindicator: Religione (classe) + Sopravvivenza (classe) + Natura (sfondo), senza l'abilità extra
        const trained = (c: Character) => c.skills.filter(s => s.proficiency !== 'untrained').map(s => s.name.toLowerCase()).sort();
        expect(trained(vind)).toEqual(['nature', 'religion', 'survival']);
        expect(trained(normal)).toEqual(['arcana', 'nature', 'survival']);
    });

    it('passaggio non Vindicator -> Vindicator: l\'abilità in più sparisce, il dato resta e torna tornando indietro', () => {
        const start = rangerWith('edge_precision', { skillIncreases: { 0: 'arcana' } });
        expect(prof(start, 'arcana')).toBe('trained');
        const vind = applyClassSpecializationSelection(start, 'edge_vindication');
        expect(prof(vind, 'arcana')).toBe('untrained');
        expect(vind.skillIncreases?.[0]).toBe('arcana');
        const back = applyClassSpecializationSelection(vind, 'edge_flurry');
        expect(prof(back, 'arcana')).toBe('trained');
    });

    it('cambio di sfondo da Vindicator: la scelta di sovrapposizione non più giustificata viene tolta', () => {
        const other = backgrounds.find(b => b.id !== natureBg().id && !b.trainedSkills.some(s => ['nature', 'survival'].includes(s.toLowerCase())))!;
        const vind = rangerWith('edge_vindication', { skillIncreases: { 0: 'arcana' } });
        const changed = applyBackgroundSelection(vind, other.id, undefined, undefined)!;
        expect(changed.skillIncreases?.[0]).toBeUndefined();
    });

    it('un Ranger non Vindicator che cambia a uno sfondo senza Natura perde la scelta (comportamento invariato)', () => {
        const other = backgrounds.find(b => b.id !== natureBg().id && !b.trainedSkills.some(s => ['nature', 'survival'].includes(s.toLowerCase())))!;
        const start = rangerWith('edge_precision', { skillIncreases: { 0: 'arcana' } });
        expect(applyBackgroundSelection(start, other.id, undefined, undefined)!.skillIncreases?.[0]).toBeUndefined();
    });
});

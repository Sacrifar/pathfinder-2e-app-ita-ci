/**
 * Dual Class (Gamemastery Guide pp. 192-193), abilita':
 * - «For starting skills, apply the skills automatically granted by each class, and then apply the larger number of additional skills»
 *   (esempio del manuale: Chierico/Ranger -> Natura e Sopravvivenza dal Ranger, Religione dal Chierico, 4 + Int aggiuntive);
 * - «A dual-class rogue/ranger still gets the extra skill feat and skill increase at levels where the other class doesn't provide them».
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getSkillTrainingSlots, getSkillPicksOverLimit } from './skillTrainingSlots';
import { getCharacterFeatSlots, getCharacterSkillIncreaseLevels } from './levelingSchedule';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { applySecondaryClassSelection } from './characterSelections';
import { buildLevelSections } from '../components/desktop/levelSections';
import { getDeities } from '../data/deities';
import { getActiveFeats } from './featSlotUsage';
import { characterHasFeatId } from './featIdMatch';

function dual(first: string, second: string, level: number, extra: Partial<Character> = {}, on = true): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter(initializeSpellcastingForClass({
        ...c, id: `dual-${first}-${second}`, level, classId: getClassIdByName(first)!, secondaryClassId: getClassIdByName(second)!,
        variantRules: { ...c.variantRules, dualClass: on }, ...extra,
    }));
}
const off = (c: Character) => recalculateCharacter({ ...c, variantRules: { ...c.variantRules, dualClass: false } });
const rank = (c: Character, skill: string) => c.skills.find(s => s.name.toLowerCase() === skill)?.proficiency ?? 'untrained';
const skillSlotLevels = (c: Character) => getCharacterFeatSlots(c).filter(s => s.type === 'skill' && s.level <= c.level).map(s => s.level);
const labels ={ t: (k: string) => k, getName: (e: { name: string }) => e.name, language: 'en' as const };

describe('Dual Class: abilita\' iniziali delle due classi', () => {
    it('esempio del manuale, Chierico + Ranger: Natura e Sopravvivenza dal Ranger, Religione dal Chierico, 4 abilita\' aggiuntive', () => {
        const c = dual('Cleric', 'Ranger', 1, { classSpecializationId: 'doctrine_cloistered' });
        for (const skill of ['nature', 'survival', 'religion']) expect(rank(c, skill), skill).toBe('trained');
        expect(getSkillTrainingSlots(c).classSkillSlots).toBe(4);
        // spenta: solo il Chierico (2 aggiuntive), niente Natura/Sopravvivenza dal Ranger
        const without = off(c);
        expect(rank(without, 'nature')).toBe('untrained');
        expect(rank(without, 'survival')).toBe('untrained');
        expect(getSkillTrainingSlots(without).classSkillSlots).toBe(2);
    });

    it('nei due ordini lo stesso numero di aggiuntive (il maggiore) e le stesse abilita\' fisse', () => {
        const a = dual('Ranger', 'Cleric', 1, { secondaryClassSpecializationId: 'doctrine_cloistered' });
        expect(getSkillTrainingSlots(a).classSkillSlots).toBe(4);
        for (const skill of ['nature', 'survival', 'religion']) expect(rank(a, skill), skill).toBe('trained');
    });

    it('la specializzazione della seconda classe addestra le sue abilita\' (Guerriero + Ladro ladro: Furtivita\' e Latrocinio)', () => {
        const c = dual('Fighter', 'Rogue', 1, { secondaryClassSpecializationId: 'racket_thief' });
        expect(rank(c, 'stealth')).toBe('trained');
        expect(rank(c, 'thievery')).toBe('trained');
        expect(getSkillTrainingSlots(c).classSkillSlots).toBe(7);
        expect(rank(off(c), 'thievery')).toBe('untrained');
    });

    it('la scelta di abilita\' della seconda classe (Mago + Guerriero: Atletica) ha un campo suo, una riga nel piano e se ne va col cambio di classe', () => {
        const base = dual('Wizard', 'Fighter', 1);
        const row = getFeaturePlanChoices(base, labels).find(p => p.id === 'second-class-skill');
        expect(row?.parentId).toBe('secondaryClass');
        expect(row?.options.map(o => o.value).sort()).toEqual(['acrobatics', 'athletics']);
        const picked = recalculateCharacter(row!.select(base, 'athletics'));
        expect(picked.secondaryClassSkillChoice).toBe('athletics');
        expect(picked.classSkillChoice).toBeUndefined();
        expect(rank(picked, 'athletics')).toBe('trained');
        expect(rank(off(picked), 'athletics')).toBe('untrained');
        // cambio della seconda classe: la scelta del Guerriero se ne va
        const changed = applySecondaryClassSelection(picked, getClassIdByName('Rogue')!);
        expect(changed.secondaryClassSkillChoice).toBeUndefined();
    });

    it('la scelta della prima classe resta della prima (Guerriero + Mago: Acrobazia), la seconda classe non ha riga', () => {
        const c = dual('Fighter', 'Wizard', 1, { classSkillChoice: 'acrobatics' });
        expect(rank(c, 'acrobatics')).toBe('trained');
        expect(getFeaturePlanChoices(c, labels).some(p => p.id === 'second-class-skill')).toBe(false);
    });

    it('la Lore fissa della seconda classe (Guerriero + Comandante: Conoscenze della Guerra), col grado che ha per quella classe', () => {
        const lore = (c: Character) => c.skills.find(s => s.name === 'Warfare Lore')?.proficiency;
        const c = dual('Fighter', 'Commander', 7);
        expect(lore(c)).toBe(lore(dual('Commander', 'Fighter', 7)));
        expect(lore(c)).toBe('master');
        expect(lore(off(c))).toBeUndefined();
    });

    it('l\'abilita\' della divinita\' del Chierico e del Campione anche come seconda classe', () => {
        const deity = getDeities().find(d => d.skills.length > 0 && d.skills.every(s => s.name.toLowerCase() !== 'religion'))!;
        const skill = deity.skills[0].name.toLowerCase();
        const cleric = dual('Fighter', 'Cleric', 1, { deityId: deity.id, secondaryClassSpecializationId: 'doctrine_warpriest' });
        expect(rank(cleric, skill), `${deity.name}: ${skill}`).toBe('trained');
        expect(rank(off(cleric), skill)).toBe('untrained');
        const champion = dual('Fighter', 'Champion', 1, { deityId: deity.id, secondaryClassSpecializationId: 'cause_justice' });
        expect(rank(champion, skill)).toBe('trained');
        expect(rank(off(champion), skill)).toBe('untrained');
    });

    it('sovrapposizione tra le due classi (Chierico + Campione: Religione da tutte e due) da\' uno slot di sovrapposizione', () => {
        const c = dual('Cleric', 'Champion', 1, { classSpecializationId: 'doctrine_warpriest', secondaryClassSpecializationId: 'cause_justice' });
        expect(getSkillTrainingSlots(c).overlapSlots).toBe(getSkillTrainingSlots(off(c)).overlapSlots + 1);
    });

    it('variante spenta: le scelte libere in piu\' restano salvate ma sono segnalate oltre il limite', () => {
        const picks = ['Acrobatics', 'Athletics', 'Crafting', 'Deception', 'Diplomacy', 'Intimidation', 'Medicine'];
        const c = dual('Fighter', 'Rogue', 1, { secondaryClassSpecializationId: 'racket_thief', manualSkillTraining: picks });
        expect(getSkillPicksOverLimit(c)).toEqual([]);
        const without = off(c);
        expect(without.manualSkillTraining).toEqual(picks);
        expect(getSkillPicksOverLimit(without).length).toBe(picks.length - getSkillTrainingSlots(without).totalSlots);
    });
});

describe('Dual Class: talenti di abilita\' e aumenti in piu\' del Ladro', () => {
    it('Guerriero + Ladro: un talento di abilita\' a ogni livello (uno solo per livello); spenta solo ai livelli pari', () => {
        const c = dual('Fighter', 'Rogue', 6, { secondaryClassSpecializationId: 'racket_thief' });
        expect(skillSlotLevels(c)).toEqual([1, 2, 3, 4, 5, 6]);
        expect(skillSlotLevels(off(c))).toEqual([2, 4, 6]);
        // fino al 20: uno per livello, nessun doppione ai livelli pari
        expect(getCharacterFeatSlots(c).filter(s => s.type === 'skill').map(s => s.level))
            .toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    });

    it('Guerriero + Ladro: aumento di abilita\' anche ai livelli del solo Ladro, nel piano e nel ricalcolo; spenta resta salvato ma non conta', () => {
        const c = dual('Fighter', 'Rogue', 4, { secondaryClassSpecializationId: 'racket_thief', skillIncreases: { 2: 'Stealth' } });
        expect(getCharacterSkillIncreaseLevels(c)).toContain(2);
        expect(getCharacterSkillIncreaseLevels(off(c))).not.toContain(2);
        expect(rank(c, 'stealth')).toBe('expert');
        const level2 = buildLevelSections({
            character: c, t: (k: string) => k, language: 'en', getName: (e: { name: string }) => e.name, choiceSummary: () => '',
            ancestryName: '', className: 'Fighter', secondaryClassName: 'Rogue', backgroundName: '', heritageName: '',
            onOpenSelection: () => undefined, onOpenFeatBrowser: () => undefined,
        } as unknown as Parameters<typeof buildLevelSections>[0]).find(s => s.level === 2)!;
        expect(level2.choices.some(ch => ch.id === 'skillIncrease2')).toBe(true);
        const without = off(c);
        expect(without.skillIncreases?.[2]).toBe('Stealth');
        expect(rank(without, 'stealth')).not.toBe('expert');
    });

    it('Guerriero + Ladro: un talento di abilita\' scelto al livello 3 (solo del Ladro) con la variante spenta resta nella lista ma non conta, e torna', () => {
        const feat = { featId: 'assurance', level: 3, source: 'skill' as const, slotType: 'skill' as const, choices: ['Athletics'] };
        const even = { featId: 'quick-jump', level: 2, source: 'skill' as const, slotType: 'skill' as const };
        const mine = (feats: Character['feats']) => feats.map(f => f.featId).filter(id => id === 'quick-jump' || id === 'assurance');
        const c = dual('Fighter', 'Rogue', 4, { secondaryClassSpecializationId: 'racket_thief', feats: [even, feat] });
        expect(mine(getActiveFeats(c))).toEqual(['quick-jump', 'assurance']);
        const without = off(c);
        expect(mine(without.feats)).toEqual(['quick-jump', 'assurance']);
        expect(mine(getActiveFeats(without))).toEqual(['quick-jump']);
        expect(characterHasFeatId(without, 'assurance')).toBe(false);
        expect(mine(getActiveFeats(recalculateCharacter({ ...without, variantRules: { ...without.variantRules, dualClass: true } }))))
            .toEqual(['quick-jump', 'assurance']);
    });

    it('Ladro + Guerriero: lo stesso calendario (l\'ordine non conta)', () => {
        const a = dual('Rogue', 'Fighter', 6, { classSpecializationId: 'racket_thief' });
        expect(skillSlotLevels(a)).toEqual([1, 2, 3, 4, 5, 6]);
        expect(getCharacterSkillIncreaseLevels(a)).toEqual(getCharacterSkillIncreaseLevels(dual('Fighter', 'Rogue', 6, { secondaryClassSpecializationId: 'racket_thief' })));
    });
});

import { beforeAll, describe, expect, it } from 'vitest';
import { ancestries, backgrounds, classes } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { applyBackgroundSelection } from '../../utils/characterSelections';
import { countPendingChoices, buildLevelSections, isChoicePending } from './levelSections';

/* QA E1-3, K: la scheda «Abilità del background» stava dopo la classe e le lingue, lontana dal background: sembrava mancare */
beforeAll(async () => { await loadContentTranslations(); }, 60000);

const sectionsFor = (character: Character) => buildLevelSections({
    character, t: (key: string) => key, language: 'en', getName: (entity: { name: string }) => entity.name, choiceSummary: () => '',
    ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
    selectedAncestry: ancestries.find(a => a.id === character.ancestryId), selectedBackground: backgrounds.find(b => b.id === character.backgroundId),
    selectedClass: classes.find(c => c.id === character.classId), onOpenSelection: () => {}, openChoiceModal: () => {},
});
const sheet = (background: string, extra: Partial<Character> = {}) => {
    const base = { ...createEmptyCharacter(), level: 1, ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: classes.find(c => c.name === 'Fighter')!.id } as Character;
    return recalculateCharacter({ ...applyBackgroundSelection(base, backgrounds.find(b => b.name === background)!.id, undefined, undefined)!, ...extra });
};
const rowsAtFirstLevel = (character: Character) => sectionsFor(character).find(s => s.level === 1)!.choices;

describe('la scelta dell’abilità del background sta sotto il background', () => {
    // un selettore senza altre righe, uno col talento che dipende dalla scelta, uno con un talento fisso del background
    it.each(['Anti-Thrune Saboteur', 'Martial Disciple', 'Friend of Greensteeples', 'Scholar'])('%s', background => {
        const character = sheet(background);
        const rows = rowsAtFirstLevel(character);
        // tra il background e la scheda ci sono solo le sotto-scelte rientrate del background
        let after = rows.findIndex(r => r.id === 'background') + 1;
        while (rows[after]?.parentId) after++;
        expect(rows[after].id).toBe('choice-backgroundSkill-1-0');
        expect(rows.filter(r => r.id === 'choice-backgroundSkill-1-0')).toHaveLength(1);
        expect(after, 'prima della classe').toBeLessThan(rows.findIndex(r => r.id === 'class'));
    });

    it('resta una scelta da fare come prima', () => {
        const without = sheet('Anti-Thrune Saboteur');
        const card = rowsAtFirstLevel(without).find(r => r.id === 'choice-backgroundSkill-1-0')!;
        expect([card.parentId, card.required, isChoicePending(card)]).toEqual([undefined, true, true]);
        const onlyCard = (character: Character) => countPendingChoices(sectionsFor(character).map(s => ({ ...s, choices: s.choices.filter(c => c.id === 'choice-backgroundSkill-1-0') })), 1);
        expect(onlyCard(without)).toBe(1);
        const chosen = { ...sheet('Anti-Thrune Saboteur', { backgroundSkillChoice: 'deception' }) };
        const chosenCard = buildLevelSections({
            character: chosen, t: (key: string) => key, language: 'en', getName: (entity: { name: string }) => entity.name, choiceSummary: () => 'Deception',
            ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
            selectedAncestry: ancestries.find(a => a.id === chosen.ancestryId), selectedBackground: backgrounds.find(b => b.id === chosen.backgroundId),
            selectedClass: classes.find(c => c.id === chosen.classId), onOpenSelection: () => {}, openChoiceModal: () => {},
        }).flatMap(s => s.choices).find(c => c.id === 'choice-backgroundSkill-1-0')!;
        expect(isChoicePending(chosenCard)).toBe(false);
    });

    it('senza una scelta di abilità la scheda non c’è', () => {
        expect(rowsAtFirstLevel(sheet('Guard')).map(r => r.id)).not.toContain('choice-backgroundSkill-1-0');
    });
});

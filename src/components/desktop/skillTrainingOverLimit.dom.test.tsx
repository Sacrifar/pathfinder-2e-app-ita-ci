// @vitest-environment happy-dom
/**
 * Ricontrollo di #319: posti di addestramento oltre il limite. Un Alchimista (la classe addestra già Artigianato) col Conservator su
 * Artigianato ha un posto in più; passando a Furto la sovrapposizione sparisce, il posto va via e le abilità spese restano una in più
 * del consentito, tutte addestrate. Non si cancella nulla: la finestra e il piano lo dicono, e il giocatore ne toglie una.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character } from '../../types';
import { ancestries, backgrounds, classes } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { loadContentTranslations } from '../../data/i18n';
import { LanguageProvider } from '../../hooks/useLanguage';
import { it as italian } from '../../i18n/it';
import { en as english } from '../../i18n/en';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { getOriginChoices } from '../../utils/originGrants';
import { getSkillTrainingSlots } from '../../utils/skillTrainingSlots';
import { buildLevelSections } from './levelSections';
import { SkillTrainingModal } from './SkillTrainingModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
beforeAll(async () => { await loadContentTranslations(); }, 60000);

const labels = (language: 'it' | 'en') => ({
    language, t: (key: string) => (language === 'it' ? italian : english as Record<string, string>)[key as never] || key,
    getName: (entity: { name: string; nameIt?: string }) => (language === 'it' ? entity.nameIt || entity.name : entity.name),
});
const NOTICE = { it: 'Uno slot oltre il limite: togli un\'abilità.', en: 'One slot over the limit: remove one skill.' };
const conservator = () => backgrounds.find(b => b.name === 'Conservator')!;
const slot = (character: Character, id: string) => getFeaturePlanChoices(character, labels('it')).find(s => s.id === id)!;
/** La scelta del background e i posti liberi si scrivono dal piano, come fa il giocatore */
const pickBackground = (character: Character, skill: string): Character => {
    const option = getOriginChoices('background', conservator().id)[0].options.find(o => o.value.includes(`"${skill}"`))!;
    return slot(character, 'background-conservator').select(character, option.value);
};
const fillSlots = (character: Character, avoid: string[]): Character => {
    let out = character;
    for (let index = 0; index < getSkillTrainingSlots(out).totalSlots; index++) {
        const free = slot(out, `class-training-${index}`);
        if (!free.value) out = free.select(out, free.options.map(o => o.value).find(v => !avoid.includes(v))!);
    }
    return out;
};
/** Con Artigianato (posto in più) tutti i posti spesi, mai su Furto */
const onCrafting = (): Character => fillSlots(pickBackground(recalculateCharacter({
    ...createEmptyCharacter(), level: 1, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classId: classes.find(c => c.name === 'Alchemist')!.id, backgroundId: conservator().id,
}), 'crafting'), ['Thievery']);
const row = (character: Character, language: 'it' | 'en') => buildLevelSections({
    character, ...labels(language), choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null,
    backgroundName: '', heritageName: '', selectedAncestry: ancestries.find(a => a.id === character.ancestryId),
    selectedBackground: backgrounds.find(b => b.id === character.backgroundId), selectedClass: classes.find(c => c.id === character.classId),
    onOpenSelection: () => {}, openChoiceModal: () => {},
}).flatMap(section => section.choices).find(choice => choice.id === 'skillTraining')!;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => { container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(async () => { await act(async () => { root.unmount(); }); container.remove(); localStorage.clear(); });

let applied: string[] | undefined;
const openWindow = async (character: Character, language: 'it' | 'en') => {
    localStorage.setItem('pf2e-language', language);
    applied = undefined;
    await act(async () => { root.render(<LanguageProvider><SkillTrainingModal character={character} onClose={() => undefined} onApply={(_, manual) => { applied = manual; }} /></LanguageProvider>); });
};
const text = () => (container.textContent ?? '').replace(/\s+/g, ' ');

describe('posti di addestramento oltre il limite', () => {
    it('B828: il piano e la finestra del Campione di Iomedae mostrano il terzo posto per Intimidazione', async () => {
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Champion')!, deityId: 'deity-iomedae',
            backgroundId: backgrounds.find(b => b.name === 'Ulfen Raider')!.id,
            manualSkillTraining: ['Arcana', 'Medicine'],
        });
        await openWindow(c, 'it');
        expect.soft(text()).toContain('2/3');
        expect.soft(text()).toContain(`${italian['builder.skillOverlapSlots']}:+1`);
        expect(row(c, 'it')).toMatchObject({ currentCount: 2, maxValue: 3 });
    });

    it('il caso: con Artigianato un posto in più; passando a Furto resta un’abilità di troppo, tutte salvate', () => {
        const crafting = onCrafting();
        const total = getSkillTrainingSlots(crafting).totalSlots;
        expect(crafting.manualSkillTraining).toHaveLength(total);
        const thievery = pickBackground(crafting, 'thievery');
        expect(getSkillTrainingSlots(thievery).totalSlots).toBe(total - 1);
        expect(thievery.manualSkillTraining).toEqual(crafting.manualSkillTraining);
        const back = pickBackground(thievery, 'crafting');
        expect(back.manualSkillTraining).toEqual(crafting.manualSkillTraining);
    });

    it.each(['it', 'en'] as const)('piano (%s): la riga conta le abilità spese e lo dice', language => {
        const crafting = onCrafting();
        const total = getSkillTrainingSlots(crafting).totalSlots;
        expect(row(crafting, language).staleNote).toBeUndefined();
        const over = row(pickBackground(crafting, 'thievery'), language);
        expect([over.currentCount, over.maxValue]).toEqual([total, total - 1]);
        expect(over.staleNote).toBe(NOTICE[language]);
        expect(row(pickBackground(pickBackground(crafting, 'thievery'), 'crafting'), language).staleNote).toBeUndefined();
    });

    it.each(['it', 'en'] as const)('finestra (%s): avviso accanto al conteggio, e togliendo un’abilità sparisce', async language => {
        const crafting = onCrafting();
        const total = getSkillTrainingSlots(crafting).totalSlots;
        await openWindow(crafting, language);
        expect(text()).not.toContain(NOTICE[language]);
        // il contatore è verde solo entro il limite (QA E1-3, J: «5/4» restava verde accanto all'avviso)
        const counter = () => container.querySelector('.skill-info-row.selected')!.classList.contains('over');
        expect(counter()).toBe(false);
        await act(async () => { root.unmount(); });
        root = createRoot(container);
        await openWindow(pickBackground(crafting, 'thievery'), language);
        expect(text()).toContain(NOTICE[language]);
        expect(text()).toContain(`${total}/${total - 1}`);
        expect(counter()).toBe(true);
        const selected = container.querySelectorAll<HTMLButtonElement>('.skill-option.selected');
        expect(selected).toHaveLength(total);
        expect(selected[0].disabled).toBe(false);
        await act(async () => { selected[0].click(); });
        expect(text()).not.toContain(NOTICE[language]);
        expect(counter()).toBe(false);
        await act(async () => { container.querySelector<HTMLButtonElement>('.modal-footer .modal-btn-primary')!.click(); });
        expect(applied).toHaveLength(total - 1);
    });

    it('con due abilità di troppo l’avviso lo dice al plurale', () => {
        const crafting = onCrafting();
        const over = pickBackground(crafting, 'thievery');
        const two = { ...over, manualSkillTraining: [...over.manualSkillTraining!, 'Survival'] };
        expect(row(two, 'it').staleNote).toBe('Slot oltre il limite: 2. Togli 2 abilità.');
        expect(row(two, 'en').staleNote).toBe('2 slots over the limit: remove 2 skills.');
    });
});

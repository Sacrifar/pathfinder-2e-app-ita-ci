// @vitest-environment happy-dom
/** Rilievi L2 22 e 23 sulle finestre vere: cosa resta salvato dopo la conferma, anche se la scheda cambia a finestra aperta */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { ancestries, backgrounds, classes, heritages } from '../../data';
import { createEmptyCharacter } from '../../types';
import type { Character, CharacterFeat } from '../../types';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getChoiceSlots, type CharacterChoiceKind } from '../../utils/choiceActions';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import { CharacterChoiceModal } from './CharacterChoiceModal';
import { PlanChoiceModal } from './PlanChoiceModal';

const actFlag = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
let previousActFlag: boolean | undefined;
beforeAll(() => { previousActFlag = actFlag.IS_REACT_ACT_ENVIRONMENT; actFlag.IS_REACT_ACT_ENVIRONMENT = true; });
afterAll(() => {
    if (previousActFlag === undefined) delete actFlag.IS_REACT_ACT_ENVIRONMENT; else actFlag.IS_REACT_ACT_ENVIRONMENT = previousActFlag;
});

let container: HTMLDivElement;
let root: Root;
let saved: Character[];
let closed: number;
beforeEach(() => {
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    saved = [];
    closed = 0;
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.clear();
});

const multilingual = (level: number): CharacterFeat => ({ featId: 'multilingual', level, source: 'general', slotType: 'general' });
/** Umano, tre caselle di lingua al 2° e cinque al 4° */
const human = (chosenLanguages: string[], patch: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: classes.find(c => c.name === 'Fighter')!.id,
    level: 2, feats: [multilingual(2), multilingual(4)], chosenLanguages, ...patch,
});
const show = (character: Character, kind: CharacterChoiceKind, slotIndex?: number, level?: number) => act(async () => {
    root.render(<LanguageProvider><CharacterChoiceModal kind={kind} slotIndex={slotIndex} level={level} character={character}
        onCharacterUpdate={c => saved.push(c)} onClose={() => { closed++; }} /></LanguageProvider>);
});
const button = (selector: string) => container.querySelector<HTMLButtonElement>(selector)!;
const click = (selector: string) => act(async () => { button(selector).click(); });
const confirm = '.modal-footer .modal-btn-primary';
const select = (index: number, value: string) => act(async () => {
    const element = container.querySelectorAll<HTMLSelectElement>('select.choice-select')[index];
    element.value = value;
    element.dispatchEvent(new Event('change', { bubbles: true }));
});
const known = (c: Character) => [...c.languages!].sort();
const five = ['Draconic', 'Elven', 'Fey', 'Goblin', 'Jotun'];

describe('finestra di una casella di lingua', () => {
    it('«Rimuovi lingua» lascia la casella vuota; la lingua conservata si può scegliere adesso e conta una volta', async () => {
        await show(human(five), 'languages', 1, 2);
        await click('.language-picker-remove');
        expect(known(saved[0])).toEqual(['Common', 'Draconic', 'Fey']);
        // la pagina chiude la finestra dopo la conferma: si riapre da capo
        await act(async () => { root.unmount(); });
        root = createRoot(container);
        await show(saved[0], 'languages', 1, 2);
        expect(container.querySelector('.language-picker-count-total')!.textContent).toBe('3/4');
        await click('[data-testid="language-goblin"]');
        await click(confirm);
        expect(known(saved[1])).toEqual(['Common', 'Draconic', 'Fey', 'Goblin']);
        expect(known(recalculateCharacter({ ...saved[1], level: 4 }))).toEqual(['Common', 'Draconic', 'Fey', 'Goblin', 'Jotun']);
    });

    it('la casella di un livello ancora da raggiungere mostra e cambia la sua lingua, senza toccare la scheda di oggi', async () => {
        const c = human(five);
        await show(c, 'languages', 3, 4);
        expect(container.querySelector('[data-testid="language-goblin"]')!.getAttribute('aria-pressed')).toBe('true');
        await click('.language-picker-remove');
        expect(saved[0].languages).toEqual(c.languages);
        expect(known(recalculateCharacter({ ...saved[0], level: 4 }))).toEqual(['Common', 'Draconic', 'Elven', 'Fey', 'Jotun']);
    });

    it('scheda cambiata a finestra aperta: segue la sua lingua, non quella arrivata nella casella', async () => {
        const c = human(['Elven', 'Draconic', 'Fey', 'Goblin', 'Jotun']);
        await show(c, 'languages', 1, 2);
        // ora elfo: Elven è automatica e Draconic passa nella prima casella
        await show(recalculateCharacter({ ...c, ancestryId: ancestries.find(a => a.name === 'Elf')!.id }), 'languages', 1, 2);
        await click('[data-testid="language-dwarven"]');
        await click(confirm);
        expect(known(saved[0])).toEqual(['Common', 'Dwarven', 'Elven', 'Fey', 'Goblin']);
    });

    it('scheda cambiata a finestra aperta: una scelta diventata automatica non si conferma', async () => {
        const c = human(['Draconic']);
        await show(c, 'languages', 1, 2);
        await click('[data-testid="language-elven"]');
        expect(button(confirm).disabled).toBe(false);
        await show(recalculateCharacter({ ...c, ancestryId: ancestries.find(a => a.name === 'Elf')!.id }), 'languages', 1, 2);
        expect(button(confirm).disabled).toBe(true);
    });

    it('scheda cambiata a finestra aperta: senza più la casella la finestra si chiude e non salva', async () => {
        const c = human(five);
        await show(c, 'languages', 2, 2);
        await show(recalculateCharacter({ ...c, level: 1 }), 'languages', 2, 1);
        expect(closed).toBeGreaterThan(0);
        expect(container.querySelector('.language-picker-modal')).toBeNull();
        expect(saved).toEqual([]);
    });
});

describe('finestra con tutte le caselle', () => {
    it('lingue: svuotare, scegliere quella conservata e conservare il resto', async () => {
        await show(human(five), 'languages');
        await select(0, '');
        await select(2, 'Jotun');
        await click(confirm);
        expect(known(saved[0])).toEqual(['Common', 'Elven', 'Jotun']);
        expect(known(recalculateCharacter({ ...saved[0], level: 4 }))).toEqual(['Common', 'Elven', 'Goblin', 'Jotun']);
    });

    it('lingue: scheda cambiata a finestra aperta, la conferma parte dalla scheda di adesso', async () => {
        const c = human(['Elven', 'Draconic', 'Fey', 'Goblin', 'Jotun']);
        await show(c, 'languages');
        const elf = recalculateCharacter({ ...c, ancestryId: ancestries.find(a => a.name === 'Elf')!.id });
        await show(elf, 'languages');
        await click(confirm);
        expect(saved[0].chosenLanguages).toEqual(c.chosenLanguages);
        expect(known(saved[0])).toEqual(known(elf));
    });

    it('background: una scelta fatta nel piano a finestra aperta non va persa, e un altro background non eredita le caselle', async () => {
        const experiment = backgrounds.find(b => b.name === 'Magical Experiment')!;
        const archer = backgrounds.find(b => b.name === 'Student of Archery')!;
        const c = human([], { backgroundId: experiment.id, backgroundChoices: { magicalExperiment: 'resistant-skin', energy1: 'fire' } });
        await show(c, 'backgroundChoices');
        await select(1, 'cold');
        await show({ ...c, backgroundChoices: { ...c.backgroundChoices, energy2: 'acid' } }, 'backgroundChoices');
        await click(confirm);
        expect(saved[0].backgroundChoices).toEqual({ magicalExperiment: 'resistant-skin', energy1: 'cold', energy2: 'acid' });
        await show({ ...c, backgroundId: archer.id, backgroundChoices: { weapon: 'longbow' } }, 'backgroundChoices');
        await click(confirm);
        expect(saved[1].backgroundChoices).toEqual({ weapon: 'longbow' });
    });
});

/** Rilievo R5: la finestra di una casella del piano resta quella dell'origine per cui è stata aperta */
describe('finestra del piano aperta mentre background o retaggio cambiano', () => {
    const background = (name: string) => backgrounds.find(b => b.name === name)!.id;
    const boxes = (c: Character) => getFeaturePlanChoices(c, { t: key => key, getName: e => e.name, language: 'en' }).filter(b => b.parentId === 'background' || b.parentId === 'heritage');
    const answer = async (box: PlanChoice, character: Character) => {
        const value = box.text ? 'Test Lore' : box.options.at(-1)!.value;
        const window = (choice: PlanChoice, now: Character) => root.render(<LanguageProvider><PlanChoiceModal key={choice.id} choice={{ ...choice, value, options: choice.text ? [] : choice.options }} character={now}
            onCharacterUpdate={c => saved.push(c)} onClose={() => { closed++; }} /></LanguageProvider>);
        await act(async () => window(box, character));
        await click(confirm);
    };
    const picks = (c: Character) => ({
        choices: c.backgroundChoices, lore: c.backgroundLoreChoice, zodiac: c.backgroundChoice, first: c.skillIncreases?.[0],
        heritage: c.heritageChoice, heritageSkill: c.heritageSkillChoice, heritageGrants: c.heritageGrantPicks, heritageChoices: c.heritageChoices,
    });

    it.each(['Concordance Researcher', 'Student of Archery', 'Amateur Director', 'Magical Experiment', 'Zodiac Bound', 'Sign Bound', 'Harrow-Chosen', 'Harrow-Led', 'Scout'])('%s: la risposta non finisce sul background nuovo', async name => {
        const before = human([], { backgroundId: background(name) });
        const other = name === 'Student of Archery' ? 'Concordance Researcher' : 'Student of Archery';
        const now = human([], { backgroundId: background(other), backgroundChoices: other === 'Student of Archery' ? { weapon: 'longbow' } : undefined });
        const open = boxes(before).filter(b => b.parentId === 'background');
        expect(open.length).toBeGreaterThan(0);
        for (const box of open) {
            saved = [];
            await answer(box, now);
            for (const c of saved) expect(picks(c), box.id).toEqual(picks(now));
            // sul suo background la risposta si salva ancora
            saved = [];
            await answer(box, before);
            expect(picks(saved[0]), box.id).not.toEqual(picks(before));
        }
    });

    it('finestra delle scelte: la risposta non confermata di un background non passa a un altro che offre la stessa voce', async () => {
        const skillsOf = (c: Character) => getChoiceSlots(c, 'backgroundSkill')[0]?.options ?? [];
        const all = backgrounds.map(b => human([], { backgroundId: b.id })).filter(c => skillsOf(c).length > 1);
        const before = all[0];
        const now = all.find(c => c !== before && skillsOf(c).some(o => skillsOf(before).includes(o)))!;
        await show(before, 'backgroundSkill');
        await select(0, skillsOf(now).find(o => skillsOf(before).includes(o))!);
        await show(now, 'backgroundSkill');
        await click(confirm);
        for (const c of saved) expect(c.backgroundSkillChoice).toBe(now.backgroundSkillChoice);
    });

    it('la risposta di un retaggio non finisce sul retaggio nuovo', async () => {
        const asking = heritages.map(h => human([], { ancestryId: h.ancestryId, heritageId: h.id })).map(c => ({ c, open: boxes(c).filter(b => b.parentId === 'heritage' && (b.text || b.options.length)) }))
            .filter(x => x.open.length).slice(0, 12);
        expect(asking.length).toBeGreaterThan(3);
        for (const { c, open } of asking) for (const box of open) {
            const now = human([], { ancestryId: c.ancestryId, heritageId: heritages.find(h => h.id !== c.heritageId)!.id });
            saved = [];
            await answer(box, now);
            for (const after of saved) expect(picks(after), `${c.heritageId} ${box.id}`).toEqual(picks(now));
        }
    });
});

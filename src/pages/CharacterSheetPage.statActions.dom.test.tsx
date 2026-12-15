// @vitest-environment happy-dom
/**
 * L2 del banco di certificazione: per gli stessi clic sulle finestre vere (aumenti, abilità, scelte), la pagina e le funzioni
 * estratte (utils/boostActions.ts, skillActions.ts, choiceActions.ts + utils/characterUpdate.ts) danno la stessa scheda, e le
 * finestre offrono gli stessi valori delle funzioni. Il piano (DesktopCharacterLayout) è uno stub che apre le finestre.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { AbilityName, Character } from '../types';
import { ancestries, backgrounds, skills as allSkills } from '../data';
import { CharacterChoiceModal } from '../components/desktop/CharacterChoiceModal';
import { getEffectiveAncestryBoosts, sanitizeVoluntaryFlaws } from '../utils/ancestryBoosts';
import {
    applyAbilityBoosts, applyLevelUpBoosts, boostsFromSources, buildAncestryBoostSource, getBoostSources, getLevelUpBoostRules,
    previewBoostScores, toggleBoostSource, toggleLevelUpBoost, toggleVoluntaryFlaw, type BoostSource,
} from '../utils/boostActions';
import { getSkillProficienciesBeforeIncrease } from '../utils/characterRecalculator';
import {
    applyCharacterChoice, canConfirmChoice, getChoiceSlots, getVisibleChoiceFlags, narrowChoiceOptions, type CharacterChoiceKind,
} from '../utils/choiceActions';
import { _resetCharacterStorageForTests, getCharacter, upsertCharacter } from '../utils/characterStorage';
import { prepareCharacterUpdate } from '../utils/characterUpdate';
import { getOriginChoices } from '../utils/originGrants';
import {
    applyExtraSkillIncrease, applySkillIncrease, applySkillTraining, buildSkillTraining, getIncreasableSkills,
    getSavedSkillIncrease, getSkillTrainingOffer, isSkillAlreadyTrained, toggleSkillPick,
} from '../utils/skillActions';

const seen = vi.hoisted(() => ({ character: null as unknown, openSlot: null as unknown }));

vi.mock('../hooks/useLanguage', () => {
    const t = (k: string) => k;
    const getName = (e: { name: string }) => e.name;
    return {
        useLanguage: () => ({ t, language: 'en' }),
        useLocalizedName: () => getName,
        useLocalizedDescription: () => () => '',
    };
});
vi.mock('../hooks/useTurnEffects', () => ({ useTurnEffects: () => undefined }));
vi.mock('../hooks/useAllyEffectsReconcile', () => ({ useAllyEffectsReconcile: () => undefined }));
vi.mock('../components/desktop/SheetInitiativePanel', () => ({ SheetInitiativePanel: () => null }));
vi.mock('../components/desktop', async () => {
    const Null = () => null;
    const boost = await vi.importActual<typeof import('../components/desktop/AbilityBoostModal')>('../components/desktop/AbilityBoostModal');
    const levelUp = await vi.importActual<typeof import('../components/desktop/LevelUpBoostModal')>('../components/desktop/LevelUpBoostModal');
    const training = await vi.importActual<typeof import('../components/desktop/SkillTrainingModal')>('../components/desktop/SkillTrainingModal');
    const increase = await vi.importActual<typeof import('../components/desktop/SkillIncreaseModal')>('../components/desktop/SkillIncreaseModal');
    return {
        DesktopCharacterLayout: (p: { character: Character; onOpenSelection: unknown }) => {
            seen.character = p.character;
            seen.openSlot = p.onOpenSelection;
            return null;
        },
        AbilityBoostModal: boost.AbilityBoostModal,
        LevelUpBoostModal: levelUp.LevelUpBoostModal,
        SkillTrainingModal: training.SkillTrainingModal,
        SkillIncreaseModal: increase.SkillIncreaseModal,
        FeatBrowser: Null, HeritageBrowser: Null, HeritageFeatModal: Null, AncestryBrowser: Null, BackgroundBrowser: Null,
        ClassBrowser: Null, CustomSlotsModal: Null, TacticBrowser: Null, IntBonusSkillModal: Null,
    };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root | null = null;

const ABILITIES: AbilityName[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const fixture = (name: string): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${name}.json`), 'utf8'));
const investigator = () => fixture('Q19b-investigatore-L9');
const dualClass = () => fixture('DC2-guerriero-mago-L5');
const rider = () => fixture('A-guerriero-unicorn-rider-L2');
const psychic = () => fixture('Q21d-psichico-L14');
const gradualKineticist = () => fixture('E-cineta-weapon-infusion-L5');
const abpPicks = (): Record<number, string[]> => ({ 3: ['acrobatics'], 6: ['athletics'], 9: ['acrobatics'], 13: ['arcana'], 15: ['nature'], 17: ['acrobatics', 'society'] });

const page = () => seen.character as Character;
/** Come la si confronta: senza la data del salvataggio */
const stored = (c: Character) => JSON.parse(JSON.stringify({ ...c, updatedAt: undefined })) as Record<string, unknown>;
const all = <T extends Element>(selector: string, from: ParentNode = container) => Array.from(from.querySelectorAll<T>(selector));
const click = async (element: Element) => { await act(async () => { (element as HTMLElement).click(); }); };
const applyWindow = () => click(container.querySelector('.modal-footer .modal-btn-primary')!);

async function open(character: Character) {
    upsertCharacter(character);
    root = createRoot(container);
    const { default: CharacterSheetPage } = await import('./CharacterSheetPage');
    await act(async () => {
        root!.render(
            <MemoryRouter initialEntries={[`/sheet/${character.id}`]}>
                <Routes><Route path="/sheet/:id" element={<React.Suspense fallback={null}><CharacterSheetPage /></React.Suspense>} /></Routes>
            </MemoryRouter>,
        );
    });
}

const openSlot = async (type: string, level?: number, slotIndex?: number) => {
    await act(async () => { (seen.openSlot as (t: string, l?: number, s?: number) => void)(type, level, slotIndex); });
};

/** Preme «Applica» e confronta la scheda mostrata e quella salvata con il risultato delle funzioni sulla scheda di partenza */
async function applySame(expected: (before: Character) => Character) {
    const before = structuredClone(page());
    await applyWindow();
    const want = prepareCharacterUpdate(expected(structuredClone(before)));
    expect(stored(page())).toEqual(stored(want));
    expect(stored(getCharacter(before.id)!)).toEqual(stored(want));
    return { before, changed: JSON.stringify(stored(page())) !== JSON.stringify(stored(before)) };
}

// ---------- finestra degli aumenti al 1° ----------

function boostWindow() {
    const character = structuredClone(page());
    const ancestry = ancestries.find(a => a.id === character.ancestryId)!;
    let sources = getBoostSources(character);
    let alternate = !!character.alternateAncestryBoosts;
    let flaws = sanitizeVoluntaryFlaws(character.voluntaryFlaws, getEffectiveAncestryBoosts(ancestry, character.alternateAncestryBoosts).flaws);
    const boosts = () => boostsFromSources(sources, character.abilityBoosts.levelUp);
    const options = () => ({ alternateAncestryBoosts: alternate, voluntaryFlaws: flaws });

    const button = (id: BoostSource['id'], ability: AbilityName, slot?: number) => {
        const index = sources.findIndex(s => s.id === id);
        const block = all('.boost-sources > .boost-source')[index];
        const source = sources[index];
        if (source.backgroundOptions) {
            const list = slot === 0 ? source.backgroundOptions : ABILITIES.filter(a => a !== source.selected[0]);
            return all<HTMLButtonElement>('button', all('.boost-slot', block)[slot!])[list.indexOf(ability)];
        }
        return all<HTMLButtonElement>('button', block)[ABILITIES.indexOf(ability)];
    };
    const press = async (id: BoostSource['id'], ability: AbilityName, slot?: number) => {
        await click(button(id, ability, slot));
        sources = sources.map(s => s.id === id ? toggleBoostSource(s, ability, slot) : s);
        check();
    };
    const check = () => {
        for (const source of sources) {
            if (source.backgroundOptions) continue;
            const selected = ABILITIES.filter(a => button(source.id, a).classList.contains('selected'));
            expect(selected).toEqual(ABILITIES.filter(a => source.selected.includes(a)));
        }
        const scores = previewBoostScores(character, boosts(), options());
        expect(all('.ability-scores-display .ability-value').map(e => Number(e.textContent))).toEqual(ABILITIES.map(a => scores[a]));
    };
    return {
        get sources() { return sources; },
        press, check,
        async alternate() {
            await click(container.querySelector('.boost-rule-toggle input')!);
            alternate = !alternate;
            sources = sources.map(s => s.id === 'ancestry' ? buildAncestryBoostSource(ancestry, alternate, []) : s);
            flaws = sanitizeVoluntaryFlaws(flaws, getEffectiveAncestryBoosts(ancestry, alternate).flaws);
            check();
        },
        async flaw(ability: AbilityName) {
            await click(all('.voluntary-flaw')[ABILITIES.indexOf(ability)]);
            flaws = toggleVoluntaryFlaw(flaws, ability, getEffectiveAncestryBoosts(ancestry, alternate).flaws);
            check();
        },
        apply: () => applySame(before => applyAbilityBoosts(before, previewBoostScores(before, boosts(), options()), boosts(), options())),
    };
}

/** Qualche clic in ogni fonte della finestra */
async function playBoosts(w: ReturnType<typeof boostWindow>) {
    w.check();
    const background = w.sources.find(s => s.id === 'background');
    if (background?.backgroundOptions) {
        await w.press('background', background.backgroundOptions.at(-1)!, 0);
        if (background.hasFreeBoost) await w.press('background', ABILITIES.filter(a => a !== background.backgroundOptions!.at(-1)).at(-1)!, 1);
    }
    const classSource = w.sources.find(s => s.id === 'class');
    if (classSource?.choices) await w.press('class', classSource.choices.at(-1)!);
    await w.press('free', 'cha');
    await w.press('free', 'wis');
    await w.press('free', 'str');
}

// ---------- finestra degli aumenti ai livelli successivi ----------

async function levelUpWindow(level: number, clicks: AbilityName[]) {
    await openSlot(`boost${level}`);
    const character = structuredClone(page());
    const rules = getLevelUpBoostRules(character.variantRules, character.abilityBoosts.levelUp, level);
    let picks: AbilityName[] = character.abilityBoosts.levelUp[level as 5] ?? [];
    const buttons = () => all<HTMLButtonElement>('.level-up-boost');
    const check = () => ABILITIES.forEach((ability, i) => {
        const selected = picks.includes(ability);
        expect(buttons()[i].classList.contains('selected')).toBe(selected);
        expect(buttons()[i].disabled).toBe(!selected && (picks.length >= rules.required || rules.usedInBlock.includes(ability)));
    });
    check();
    for (const ability of clicks) {
        expect(buttons()[ABILITIES.indexOf(ability)].disabled).toBe(false);
        await click(buttons()[ABILITIES.indexOf(ability)]);
        picks = toggleLevelUpBoost(picks, ability, rules.required);
        check();
    }
    expect(picks).toHaveLength(rules.required);
    return { rules, result: await applySame(before => applyLevelUpBoosts(before, level, picks)) };
}

// ---------- abilità ----------

async function trainingWindow() {
    await openSlot('skillTraining');
    const offer = getSkillTrainingOffer(structuredClone(page()));
    const list = allSkills.filter(s => s.id !== 'lore');
    let picks = offer.initialPicks;
    const buttons = () => all<HTMLButtonElement>('.skill-option');
    const free = (name: string) => !picks.includes(name) && !isSkillAlreadyTrained(offer, name, false);
    const check = () => list.forEach((skill, i) => {
        const selected = picks.includes(skill.name);
        expect(buttons()[i].classList.contains('selected')).toBe(selected);
        expect(buttons()[i].disabled).toBe(isSkillAlreadyTrained(offer, skill.name, selected) || (!selected && picks.length >= offer.totalSlots));
    });
    const press = async (name: string) => {
        await click(buttons()[list.findIndex(s => s.name === name)]);
        picks = toggleSkillPick(offer, picks, name);
        check();
    };
    check();
    return {
        offer, press,
        get picks() { return picks; },
        firstFree: () => list.find(s => free(s.name))!.name,
        lastFree: () => [...list].reverse().find(s => free(s.name))!.name,
        apply: () => applySame(before => {
            const built = buildSkillTraining(offer, picks);
            return applySkillTraining(before, built.skills, built.manualSkillTraining, built.classSkillChoice);
        }),
    };
}

async function increaseWindow(level: number, extraIndex?: number) {
    await openSlot(extraIndex === undefined ? 'skillIncrease' : 'extraSkillIncrease', level, extraIndex);
    const character = structuredClone(page());
    const offered = getIncreasableSkills(getSkillProficienciesBeforeIncrease(character, level, extraIndex), level);
    expect(all('.skill-increase-name').map(e => e.textContent)).toEqual(offered.map(s => s.name));
    const saved = getSavedSkillIncrease(character, level, extraIndex);
    expect(all('.skill-increase-option.selected .skill-increase-name').map(e => e.textContent)).toEqual(offered.filter(s => s.name === saved).map(s => s.name));
    const pick = [...offered].reverse().find(s => s.name !== saved)!.name;
    await click(all('.skill-increase-option')[offered.findIndex(s => s.name === pick)]);
    const result = await applySame(before => extraIndex === undefined
        ? applySkillIncrease(before, level, pick)
        : applyExtraSkillIncrease(before, level, extraIndex, pick));
    return { pick, result };
}

// ---------- finestra delle scelte ----------

/** Sceglie in ogni casella l'ultimo valore offerto diverso da quello che c'è, conferma e confronta con le funzioni */
async function choose(character: Character, kind: CharacterChoiceKind, level?: number, slotIndex?: number) {
    const results: Character[] = [];
    root = createRoot(container);
    await act(async () => {
        root!.render(<CharacterChoiceModal kind={kind} level={level} slotIndex={slotIndex} character={structuredClone(character)}
            onCharacterUpdate={c => results.push(c)} onClose={() => {}} />);
    });
    const slots = getChoiceSlots(character, kind, level);
    const values = slots.map(s => s.value);
    const shown = () => {
        const flags = getVisibleChoiceFlags(character, kind, slots.map(s => s.key), values);
        return slots.map((slot, i) => ({ slot, i })).filter(x => (slotIndex === undefined || x.i === slotIndex) && (!flags || flags.has(x.slot.key)));
    };
    expect(slots.length).toBeGreaterThan(0);
    let touched = 0;
    for (let i = 0; i < slots.length; i++) {
        const position = shown().findIndex(x => x.i === i);
        if (position < 0) continue;
        const select = all<HTMLSelectElement>('select.choice-select')[position];
        const offered = narrowChoiceOptions(character, kind, level, values, i, slots[i].options);
        expect(all<HTMLOptionElement>('option', select).map(o => o.value).slice(1)).toEqual(offered);
        expect(select.value).toBe(values[i]);
        const value = [...offered].reverse().find(v => v !== values[i])!;
        await act(async () => {
            Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value')!.set!.call(select, value);
            select.dispatchEvent(new Event('change', { bubbles: true }));
        });
        values[i] = value;
        touched++;
        expect(all('select.choice-select')).toHaveLength(shown().length);
    }
    expect(touched).toBeGreaterThan(0);
    const confirm = container.querySelector<HTMLButtonElement>('.modal-footer .modal-btn-primary')!;
    expect(confirm.disabled).toBe(!canConfirmChoice(kind, values, slotIndex));
    await click(confirm);
    expect(results).toHaveLength(1);
    expect(stored(results[0])).toEqual(stored(applyCharacterChoice(structuredClone(character), kind, level, values)));
    return { result: results[0], values };
}

describe('CharacterSheetPage, finestre di aumenti e abilità e le funzioni estratte: stessa scheda', () => {
    beforeEach(() => {
        localStorage.clear();
        _resetCharacterStorageForTests();
        container = document.createElement('div');
        document.body.appendChild(container);
    });

    afterEach(async () => {
        if (root) await act(async () => { root!.unmount(); });
        root = null;
        container.remove();
        document.body.innerHTML = '';
        localStorage.clear();
        _resetCharacterStorageForTests();
    });

    it.each([
        ['investigatore', investigator],
        ['guerriero/mago (Doppia Classe)', dualClass],
        ['psichico', psychic],
        ['cavaliere dell\'unicorno', rider],
    ])('aumenti al 1°, %s', async (_name, sheet) => {
        await open(sheet());
        await openSlot('boost');
        const w = boostWindow();
        await playBoosts(w);
        const { changed } = await w.apply();
        expect(changed).toBe(true);
    });

    it('aumenti al 1° con le regole facoltative: aumenti di stirpe alternativi e difetto volontario', async () => {
        const elf = ancestries.find(a => a.name === 'Elf')!;
        await open({ ...investigator(), ancestryId: elf.id });
        await openSlot('boost');
        const w = boostWindow();
        await w.flaw('str');
        await w.alternate();
        await w.press('ancestry', 'wis');
        await w.press('ancestry', 'cha');
        await w.flaw('dex');
        const { changed } = await w.apply();
        expect(changed).toBe(true);
        expect(page().alternateAncestryBoosts).toBe(true);
        expect(page().voluntaryFlaws).toEqual(['str', 'dex']);
    });

    it('aumenti al 1° con un background di tre aumenti liberi', async () => {
        const amnesiac = backgrounds.find(b => b.abilityBoosts.filter((x: string) => x === 'free').length === 3)!;
        await open({ ...investigator(), backgroundId: amnesiac.id });
        await openSlot('boost');
        const w = boostWindow();
        await w.press('background', 'cha');
        await w.press('background', 'con');
        await w.press('background', 'dex');
        const { changed } = await w.apply();
        expect(changed).toBe(true);
    });

    it('aumenti al 1°: l\'abilità di Intelligenza di un livello senza aumento di Intelligenza va via', async () => {
        const sheet = investigator();
        await open({ ...sheet, intBonusSkills: { ...sheet.intBonusSkills, 2: ['Performance'] } });
        await openSlot('boost');
        await boostWindow().apply();
        expect(page().intBonusSkills).toEqual({ 7: ['Crafting'] });
        expect(page().skills.find(s => s.name === 'Performance')?.proficiency).toBe('untrained');
    });

    it('aumenti successivi graduali: tolta l\'Intelligenza, va via l\'abilità che pagava', async () => {
        const sheet = investigator();
        expect(sheet.intBonusSkills?.[7]).toEqual(['Crafting']);
        expect(sheet.abilityBoosts.levelUp[7]).toEqual(['int']);
        await open(sheet);
        const { result } = await levelUpWindow(7, ['int', 'str']);
        expect(result.changed).toBe(true);
        expect(page().intBonusSkills?.[7]).toBeUndefined();
    });

    it('aumenti successivi graduali: la regola del blocco spegne le stesse caratteristiche', async () => {
        await open(gradualKineticist());
        await openSlot('boost4');
        const character = page();
        const rules = getLevelUpBoostRules(character.variantRules, character.abilityBoosts.levelUp, 4);
        expect(rules.gradual).toBe(true);
        expect(rules.usedInBlock.length).toBeGreaterThan(0);
        const picks = character.abilityBoosts.levelUp[4] ?? [];
        const free = ABILITIES.find(a => !rules.usedInBlock.includes(a) && !picks.includes(a))!;
        await act(async () => { root!.unmount(); });
        await open(gradualKineticist());
        const { result } = await levelUpWindow(4, [...picks, free]);
        expect(result.changed).toBe(true);
    });

    it('aumenti successivi a quattro (5°): tolta l\'Intelligenza, va via l\'abilità che pagava', async () => {
        const sheet = dualClass();
        const picks = sheet.abilityBoosts.levelUp[5]!;
        expect(picks).toContain('int');
        const skills = sheet.skills.map(s => s.name === 'Nature' ? { ...s, proficiency: 'trained' as const } : s);
        await open({ ...sheet, skills, intBonusSkills: { 5: ['Nature'] } });
        const { rules, result } = await levelUpWindow(5, ['int', ABILITIES.find(a => !picks.includes(a))!]);
        expect(rules.required).toBe(4);
        expect(result.changed).toBe(true);
        expect(page().intBonusSkills).toEqual({});
        expect(page().skills.find(s => s.name === 'Nature')?.proficiency).toBe('untrained');
    });

    it.each([
        ['investigatore', investigator],
        ['guerriero/mago (Doppia Classe)', dualClass],
        ['cavaliere dell\'unicorno', rider],
    ])('abilità iniziali, %s', async (_name, sheet) => {
        await open(sheet());
        const w = await trainingWindow();
        if (w.picks.length) await w.press(w.picks[0]);
        while (w.picks.length < w.offer.totalSlots) await w.press(w.lastFree());
        const { changed } = await w.apply();
        expect(changed).toBe(true);
    });

    it.each([
        ['investigatore', investigator],
        ['guerriero/mago (Doppia Classe)', dualClass],
        ['psichico', psychic],
    ])('aumento di abilità di un livello, e quello aggiunto a mano: %s', async (_name, sheet) => {
        await open(sheet());
        const standard = await increaseWindow(3);
        expect(standard.result.changed).toBe(true);
        expect(page().skillIncreases?.[3]).toBe(standard.pick);
        const extra = await increaseWindow(5, 1);
        expect(extra.result.changed).toBe(true);
        expect(page().extraSkillIncreaseChoices?.[5]).toEqual(['', extra.pick]);
    });

    it('aumento di abilità al 7° su un\'altra scheda (tetto Maestro)', async () => {
        await open(psychic());
        const { result } = await increaseWindow(7);
        expect(result.changed).toBe(true);
    });
});

describe('CharacterChoiceModal e choiceActions: stesse offerte e stessa scheda', () => {
    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
    });

    afterEach(async () => {
        if (root) await act(async () => { root!.unmount(); });
        root = null;
        container.remove();
        document.body.innerHTML = '';
    });

    it.each([
        ['fighterWeaponGroup', undefined],
        ['fighterWarriorOfLegend', undefined],
        ['fighterWeaponLegend', undefined],
        ['monkPath', 7],
        ['monkPath', 11],
        ['monkPath', 15],
        ['abpSkill', 3],
        ['abpSkill', 9],
        ['abpSkill', 13],
        ['abpSkill', 17],
    ] as const)('%s (livello %s)', async (kind, level) => {
        await choose({ ...dualClass(), abpSkillChoices: abpPicks() }, kind, level);
    });

    it('scelta di una sola casella (ABP, seconda del 20°)', async () => {
        await choose({ ...dualClass(), abpSkillChoices: abpPicks() }, 'abpSkill', 20, 1);
    });

    it('psichico: la mente cambia anche l\'aumento di classe', async () => {
        const sheet = psychic();
        const { result, values } = await choose(sheet, 'psychicSubconscious');
        expect(result.psychicSubconsciousMind).toBe(values[0]);
        expect(result.abilityBoosts.class).toBe(['emotional-acceptance', 'wandering-reverie'].includes(values[0]) ? 'cha' : 'int');
    });

    it('lingue: tutte le caselle insieme', async () => {
        const { result, values } = await choose(investigator(), 'languages');
        expect(values.length).toBeGreaterThan(1);
        expect(result.chosenLanguages?.slice(0, values.length)).toEqual(values);
    });

    it('abilità del background', async () => {
        const background = backgrounds.find(b => ((b as { skillChoices?: string[] }).skillChoices?.length ?? 0) > 1)!;
        await choose({ ...rider(), backgroundId: background.id }, 'backgroundSkill');
    });

    it('scelte del retaggio', async () => {
        await choose(fixture('I4e-sangue-di-drago-forma-L18'), 'heritageChoices');
    });

    it('scelte del background', async () => {
        const background = backgrounds.find(b => getOriginChoices('background', b.id).length > 0)!;
        await choose({ ...rider(), backgroundId: background.id, backgroundChoices: undefined }, 'backgroundChoices');
    });
});

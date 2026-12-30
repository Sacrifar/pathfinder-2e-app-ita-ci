// @vitest-environment happy-dom
/**
 * L2 del banco di certificazione: per gli stessi clic sulle finestre vere (aumenti, abilità, scelte), la pagina e le funzioni
 * estratte (utils/boostActions.ts, skillActions.ts, choiceActions.ts + utils/characterUpdate.ts) danno la stessa scheda, e le
 * finestre offrono gli stessi valori delle funzioni. Il piano (DesktopCharacterLayout) è uno stub che apre le finestre.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { AbilityName, Character } from '../types';
import { ancestries, backgrounds, skills as allSkills } from '../data';
import { CharacterChoiceModal } from '../components/desktop/CharacterChoiceModal';
import { getEffectiveAncestryBoosts, sanitizeVoluntaryFlaws } from '../utils/ancestryBoosts';
import { abilityLabel } from '../utils/uiLabels';
import {
    applyAbilityBoosts, applyLevelUpBoosts, boostsFromSources, buildAncestryBoostSource, getBoostSources, getLevelUpBoostRules,
    previewBoostScores, toggleBoostSource, toggleLevelUpBoost, toggleVoluntaryFlaw, type BoostSource,
} from '../utils/boostActions';
import { getSkillProficienciesBeforeIncrease } from '../utils/characterRecalculator';
import { getLevelOneBoostProgress } from '../utils/levelOneBoosts';
import {
    applyCharacterChoice, canConfirmChoice, getChoiceSlots, getVisibleChoiceFlags, narrowChoiceOptions, type CharacterChoiceKind,
} from '../utils/choiceActions';
import { CHARACTERS_STORAGE_KEY, _resetCharacterStorageForTests, flushCharacterStorage, getCharacter, upsertCharacter } from '../utils/characterStorage';
import { prepareCharacterUpdate } from '../utils/characterUpdate';
import { it as it_ } from '../i18n/it';
import { getLanguageInfo } from '../data/languages';
import { PSYCHIC_SUBCONSCIOUS_MINDS, WEAPON_GROUP_NAMES_IT } from '../utils/characterChoices';
import { migrateCharacter } from '../types/character';
import { calculateConditionPenalties } from '../utils/conditionModifiers';
import { getArmorPenalties } from '../utils/armorPenalties';
import { calculateSkills } from '../utils/sheetStats';
import { getClassIdByName } from '../data/classMetadata';
import { getOriginChoices } from '../utils/originGrants';
import {
    applyExtraSkillIncrease, applySkillIncrease, applySkillTraining, buildSkillTraining, getIncreasableSkills,
    getSavedSkillIncrease, getSkillRank, getSkillTrainingOffer, isSkillAlreadyTrained, toggleSkillPick,
} from '../utils/skillActions';

const seen = vi.hoisted(() => ({ character: null as unknown, openSlot: null as unknown, language: 'raw' as 'raw' | 'it' }));

/** «raw»: le chiavi e i nomi inglesi, per confrontare i valori; «it»: il dizionario e i nomi italiani, per i testi */
vi.mock('../hooks/useLanguage', async () => {
    const { it: itDict } = await import('../i18n/it');
    const dict = itDict as Record<string, string>;
    const t = (k: string) => (seen.language === 'it' ? dict[k] ?? k : k);
    const getName = (e: { name: string; nameIt?: string }) => (seen.language === 'it' ? e.nameIt ?? e.name : e.name);
    return {
        useLanguage: () => ({ t, language: seen.language === 'it' ? 'it' : 'en' }),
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

const actFlag = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
let previousActFlag: boolean | undefined;
beforeAll(() => { previousActFlag = actFlag.IS_REACT_ACT_ENVIRONMENT; actFlag.IS_REACT_ACT_ENVIRONMENT = true; });
afterAll(() => {
    // con isolate: false il worker passa ai file successivi: si rimette il valore di prima (anche «non impostato»)
    if (previousActFlag === undefined) delete actFlag.IS_REACT_ACT_ENVIRONMENT; else actFlag.IS_REACT_ACT_ENVIRONMENT = previousActFlag;
});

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
/** Il bonus di oggetto che ogni abilità ha sul foglio (potenziamento automatico incluso), come lo calcola la scheda */
const abpItems = (character: Character) => Object.fromEntries(
    calculateSkills(character, calculateConditionPenalties([]), getArmorPenalties(0, null)).filter(s => (s.breakdown?.item ?? 0) > 0).map(s => [s.id, s.breakdown!.item]));
/** Come la si confronta: senza la data del salvataggio */
const stored = (c: Character) => JSON.parse(JSON.stringify({ ...c, updatedAt: undefined })) as Record<string, unknown>;
const all = <T extends Element>(selector: string, from: ParentNode = container) => Array.from(from.querySelectorAll<T>(selector));
const click = async (element: Element) => { await act(async () => { (element as HTMLElement).click(); }); };
const applyWindow = () => click(container.querySelector('.modal-footer .modal-btn-primary')!);

async function open(character: Character) {
    upsertCharacter(character);
    await mountSheet(character.id);
}

async function mountSheet(id: string) {
    root = createRoot(container);
    const { default: CharacterSheetPage } = await import('./CharacterSheetPage');
    await act(async () => {
        root!.render(
            <MemoryRouter initialEntries={[`/sheet/${id}`]}>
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
    // quello che finisce davvero nel browser: la scrittura è differita, la si forza e si legge il testo salvato
    expect(flushCharacterStorage().ok).toBe(true);
    const written = (JSON.parse(localStorage.getItem(CHARACTERS_STORAGE_KEY) ?? '[]') as Character[]).find(c => c.id === before.id);
    expect(stored(written!)).toEqual(stored(want));
    // Alla riapertura ogni campo cambiato dalla finestra deve restare identico, comprese le caselle vuote.
    const reopened = stored(migrateCharacter(structuredClone(written!)));
    const wantStored = stored(want);
    const beforeStored = stored(before);
    const changedFields = Object.keys({ ...beforeStored, ...wantStored }).filter(k => JSON.stringify(wantStored[k]) !== JSON.stringify(beforeStored[k]));
    for (const field of changedFields) {
        expect(reopened[field], field).toEqual(wantStored[field]);
    }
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
            if (source.backgroundOptions) {
                // un background con opzioni: la prima casella offre le sue opzioni, la seconda ogni caratteristica tranne la scelta
                const slots = all('.boost-slot', all('.boost-sources > .boost-source')[sources.indexOf(source)]);
                expect(slots).toHaveLength(source.hasFreeBoost ? 2 : 1);
                // per ogni pulsante: quale caratteristica mostra e se è scelto (l'etichetta è quella della finestra, con la chiave al posto del testo)
                const marked = (slot: Element) => all<HTMLButtonElement>('button', slot).map(b => [b.textContent, b.classList.contains('selected')]);
                const label = (a: AbilityName) => abilityLabel(k => k, a);
                expect(marked(slots[0])).toEqual(source.backgroundOptions.map(a => [label(a), a === source.selected[0]]));
                if (source.hasFreeBoost) expect(marked(slots[1])).toEqual(ABILITIES.filter(a => a !== source.selected[0]).map(a => [label(a), a === source.selected[1]]));
                continue;
            }
            const selected = ABILITIES.filter(a => button(source.id, a).classList.contains('selected'));
            expect(selected).toEqual(ABILITIES.filter(a => source.selected.includes(a)));
            // i pulsanti spenti sono quelli che la funzione di clic non muove: stesse regole, dentro la funzione
            for (const ability of ABILITIES) {
                const unmoved = JSON.stringify(toggleBoostSource(source, ability).selected) === JSON.stringify(source.selected);
                expect([source.id, ability, button(source.id, ability).disabled]).toEqual([source.id, ability, unmoved]);
            }
        }
        const scores = previewBoostScores(character, boosts(), options());
        expect(all('.ability-scores-display .ability-value').map(e => Number(e.textContent))).toEqual(ABILITIES.map(a => scores[a]));
    };
    return {
        get sources() { return sources; },
        press, check,
        /** I pulsanti spenti di una fonte, letti nella finestra */
        disabledOf: (id: BoostSource['id']) => ABILITIES.filter(a => button(id, a).disabled),
        /** Un clic su un pulsante spento: né la finestra né la funzione cambiano nulla */
        async pressDisabled(id: BoostSource['id'], ability: AbilityName) {
            expect(button(id, ability).disabled).toBe(true);
            // la fonte si copia prima: una funzione che la cambiasse e la restituisse non passerebbe (il risultato non è più uguale alla copia)
            const source = sources.find(s => s.id === id)!;
            const before = structuredClone(source);
            await click(button(id, ability));
            expect(toggleBoostSource(source, ability)).toEqual(before);
            expect(source).toEqual(before);
            check();
        },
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
        picks = toggleLevelUpBoost(picks, ability, rules.required, rules.usedInBlock);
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
    const free = (name: string) => name !== '' && !picks.includes(name) && !isSkillAlreadyTrained(offer, name, false);
    const check = () => list.forEach((skill, i) => {
        const selected = picks.includes(skill.name);
        expect(buttons()[i].classList.contains('selected')).toBe(selected);
        expect(buttons()[i].disabled).toBe(isSkillAlreadyTrained(offer, skill.name, selected) || (!selected && picks.filter(Boolean).length >= offer.totalSlots));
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

/** `from`: il grado che l'abilità scelta deve avere prima dell'aumento (per provare un tetto) */
async function increaseWindow(level: number, extraIndex?: number, from?: string) {
    await openSlot(extraIndex === undefined ? 'skillIncrease' : 'extraSkillIncrease', level, extraIndex);
    const character = structuredClone(page());
    const offered = getIncreasableSkills(getSkillProficienciesBeforeIncrease(character, level, extraIndex), level);
    expect(all('.skill-increase-name').map(e => e.textContent)).toEqual(offered.map(s => s.name));
    const saved = getSavedSkillIncrease(character, level, extraIndex);
    expect(all('.skill-increase-option.selected .skill-increase-name').map(e => e.textContent)).toEqual(offered.filter(s => s.name === saved).map(s => s.name));
    // un'abilità che nessun altro aumento o regola alza dopo questo livello: il suo grado finale è quello di prima dell'aumento
    const ranksBefore = getSkillProficienciesBeforeIncrease(character, level, extraIndex);
    const final = (name: string) => character.skills.find(s => s.name === name)?.proficiency ?? 'untrained';
    const pick = [...offered].reverse().find(s => s.name !== saved && getSkillRank(ranksBefore, s.name) === final(s.name) && (!from || final(s.name) === from))!.name;
    if (from) expect(getSkillRank(ranksBefore, pick)).toBe(from);
    await click(all('.skill-increase-option')[offered.findIndex(s => s.name === pick)]);
    const result = await applySame(before => extraIndex === undefined
        ? applySkillIncrease(before, level, pick)
        : applyExtraSkillIncrease(before, level, extraIndex, pick));
    // l'aumento ha alzato davvero il grado di una posizione, nella scheda mostrata
    const rank = (name: string, sheet: Character) => RANKS.indexOf(sheet.skills.find(s => s.name === name)?.proficiency ?? 'untrained');
    expect(rank(pick, page())).toBe(rank(pick, character) + 1);
    return { pick, result };
}

const RANKS = ['untrained', 'trained', 'expert', 'master', 'legendary'];

// ---------- finestra delle scelte ----------

const setSelect = (select: HTMLSelectElement, value: string) => act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value')!.set!.call(select, value);
    select.dispatchEvent(new Event('change', { bubbles: true }));
});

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
        await setSelect(select, value);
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

    it('al salvataggio prima della notifica mostra la copia vincente, poi recepisce la cancellazione', async () => {
        await open(rider());
        flushCharacterStorage();
        const altra = { ...page(), heroPoints: 3 };
        upsertCharacter({ ...page(), heroPoints: 2 }, { silent: true });
        localStorage.setItem(CHARACTERS_STORAGE_KEY, JSON.stringify([altra]));
        await act(async () => { flushCharacterStorage(); await new Promise(resolve => setTimeout(resolve, 5)); });
        expect(page().heroPoints).toBe(3);
        localStorage.setItem(CHARACTERS_STORAGE_KEY, '[]');
        await act(async () => {
            window.dispatchEvent(new StorageEvent('storage', { key: CHARACTERS_STORAGE_KEY }));
            await new Promise(resolve => setTimeout(resolve, 5));
        });
        expect(container.textContent).toContain('sheet.notFoundCharacter');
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

    it.each([undefined, 'wandering-reverie'])('L2-8: aumento di classe bloccato per lo Psichico con mente %s', async mind => {
        await open({ ...psychic(), psychicSubconsciousMind: mind });
        await openSlot('boost');
        const w = boostWindow();
        expect(w.disabledOf('class')).toEqual(ABILITIES);
        const row = container.querySelector('[data-testid="boost-class-int"]')!.closest('.boost-source')!;
        expect(row.querySelector('.source-label')?.textContent).toContain('choice.psychicSubconscious');
        expect(row.querySelector('.source-count')?.textContent).toBe(mind ? '1/1' : '0/1');
        await w.pressDisabled('class', 'int');
        await w.pressDisabled('class', 'cha');
        expect(w.sources.find(s => s.id === 'class')!.selected).toEqual(mind ? ['cha'] : []);
        await w.apply();
        expect(page().abilityBoosts.class).toBe(mind ? 'cha' : '');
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

    it('aumenti al 1°: i pulsanti spenti sono i fissi della stirpe e quel che la classe non offre', async () => {
        const elf = ancestries.find(a => a.name === 'Elf')!;
        await open({ ...dualClass(), ancestryId: elf.id, abilityBoosts: { ...dualClass().abilityBoosts, ancestry: [] } });
        await openSlot('boost');
        const w = boostWindow();
        expect(w.disabledOf('ancestry')).toEqual(['dex', 'int']);
        expect(w.disabledOf('class')).toEqual(['con', 'int', 'wis', 'cha']);
        expect(w.disabledOf('free')).toEqual([]);
        for (const ability of ['dex', 'int'] as const) await w.pressDisabled('ancestry', ability);
        for (const ability of ['con', 'int', 'wis', 'cha'] as const) await w.pressDisabled('class', ability);
        await w.press('ancestry', 'cha');
        expect(w.sources.find(s => s.id === 'ancestry')!.selected).toEqual(['dex', 'int', 'cha']);
        expect((await w.apply()).changed).toBe(true);
    });

    it('aumenti al 1° con un background a opzioni (Acolyte): le due caselle, la scelta e quella libera', async () => {
        const acolyte = backgrounds.find(b => b.name === 'Acolyte')!;
        const sheet = investigator();
        await open({ ...sheet, backgroundId: acolyte.id, abilityBoosts: { ...sheet.abilityBoosts, background: [] } });
        await openSlot('boost');
        const w = boostWindow();
        const source = () => w.sources.find(s => s.id === 'background')!;
        expect(source().backgroundOptions).toEqual(['int', 'wis']);
        expect(source().hasFreeBoost).toBe(true);
        await w.press('background', 'wis', 0);
        await w.press('background', 'cha', 1);
        expect(source().selected).toEqual(['wis', 'cha']);
        // l'altra opzione vincolata (Intelligenza) vale come aumento libero della seconda casella
        await w.press('background', 'int', 1);
        expect(source().selected).toEqual(['wis', 'int']);
        expect((await w.apply()).changed).toBe(true);
        expect(page().abilityBoosts.background).toEqual(['wis', 'int']);
    });

    it('Acolyte: alla riapertura il solo Carisma resta nella casella libera', async () => {
        const acolyte = backgrounds.find(b => b.name === 'Acolyte')!;
        const sheet = investigator();
        await open({ ...sheet, backgroundId: acolyte.id, abilityBoosts: { ...sheet.abilityBoosts, background: [] } });
        await openSlot('boost');
        const w = boostWindow();
        await w.press('background', 'cha', 1);
        expect((await w.apply()).changed).toBe(true);
        expect(page().abilityBoosts.background).toEqual(['', 'cha']);

        await act(async () => { root!.unmount(); });
        _resetCharacterStorageForTests();
        await mountSheet(sheet.id);
        expect(page().abilityBoosts.background).toEqual(['', 'cha']);
        expect(page().abilityScores.cha).toBe(12);
        const ancestry = ancestries.find(a => a.id === sheet.ancestryId)!;
        expect(getLevelOneBoostProgress(page(), ancestry, acolyte)).toEqual({ current: 8, max: 9 });
        await openSlot('boost');
        const background = container.querySelector('.boost-slot')!.closest('.boost-source')!;
        const selected = all('.boost-slot', background).map(slot => slot.querySelector('.boost-option.selected')?.textContent ?? '');
        expect(selected).toEqual(['', 'CHA']);
        expect(background.querySelector('.source-count')!.textContent).toBe('1/2');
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
        const levelUp = character.abilityBoosts.levelUp;
        const rules = getLevelUpBoostRules(character.variantRules, levelUp, 4);
        expect(rules.gradual).toBe(true);
        // il blocco 2-5: le caratteristiche degli altri livelli del blocco (2°, 3° e anche il 5°, dopo: rilievo L2-9) sono nella regola
        expect(rules.usedInBlock).toEqual(expect.arrayContaining([...(levelUp[2] ?? []), ...(levelUp[3] ?? []), ...(levelUp[5] ?? [])]));
        expect(rules.usedInBlock.length).toBeGreaterThan(0);
        // e nessuna caratteristica estranea al blocco: ogni caratteristica della regola è scelta in uno degli altri livelli del blocco (2°, 3°, 5°)
        const others = [2, 3, 5].flatMap(l => levelUp[l as 2] ?? []);
        expect(rules.usedInBlock.every(a => others.includes(a))).toBe(true);
        const picks = levelUp[4] ?? [];
        // la scelta di prova non è usata da nessun livello del blocco: nessun blocco illegale viene accettato, qualunque sia la regola
        const inBlock = [2, 3, 4, 5].flatMap(l => levelUp[l as 2] ?? []);
        const free = ABILITIES.find(a => !inBlock.includes(a))!;
        // tolta la scelta del 4°, restano spente nella finestra le caratteristiche che la regola dà per usate (le stesse della funzione)
        for (const ability of picks) await click(all<HTMLButtonElement>('.level-up-boost')[ABILITIES.indexOf(ability)]);
        const disabled = all<HTMLButtonElement>('.level-up-boost').flatMap((b, i) => b.disabled ? [ABILITIES[i]] : []);
        expect([...new Set(disabled)].sort()).toEqual([...new Set(rules.usedInBlock)].sort());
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
        const firstPick = w.picks.find(Boolean);
        if (firstPick) await w.press(firstPick);
        while (w.picks.filter(Boolean).length < w.offer.totalSlots) await w.press(w.lastFree());
        const { changed } = await w.apply();
        expect(changed).toBe(true);
    });

    it.each([
        ['investigatore', investigator],
        ['guerriero/mago (Doppia Classe)', dualClass],
        ['psichico', psychic],
    ])('aumento di abilità di un livello, e quello aggiunto a mano (due in più al 5°): %s', async (_name, sheet) => {
        await open({ ...sheet(), extraSkillIncreases: { 5: 2 } });
        const standard = await increaseWindow(3);
        expect(standard.result.changed).toBe(true);
        expect(page().skillIncreases?.[3]).toBe(standard.pick);
        const extra = await increaseWindow(5, 1);
        expect(extra.result.changed).toBe(true);
        expect(page().extraSkillIncreaseChoices?.[5]).toEqual(['', extra.pick]);
        // poi anche la prima casella: la scelta già fatta nella seconda resta (la funzione non ricostruisce l'elenco da zero)
        await act(async () => { root!.unmount(); }); root = null;
        await open(page());
        const first = await increaseWindow(5, 0);
        expect(first.result.changed).toBe(true);
        expect(first.pick).not.toBe(extra.pick);
        expect(page().extraSkillIncreaseChoices?.[5]).toEqual([first.pick, extra.pick]);
    });

    it('aumento di abilità già scelto: la finestra lo riapre preselezionato (anche in una casella aggiunta)', async () => {
        // la scheda come si apre davvero (il 3° già sostituito con Atletica); l'abilità del 5° si ricava da questa, non da una scheda diversa
        const base = { ...investigator(), extraSkillIncreases: { 5: 2 } };
        const opened = { ...base, skillIncreases: { ...base.skillIncreases, 3: 'Athletics' } };
        // un'abilità che il 5° offre davvero nella casella aggiunta (scelta fra le offerte, il nome scritto come nei dati)
        const offered = getIncreasableSkills(getSkillProficienciesBeforeIncrease(opened, 5, 1), 5).map(s => s.name);
        const extra = offered.at(-1)!;
        const sheet = { ...opened, extraSkillIncreaseChoices: { 5: ['', extra] } };
        await open(sheet);
        await openSlot('skillIncrease', 3);
        expect(all('.skill-increase-option.selected .skill-increase-name').map(e => e.textContent)).toEqual(['Athletics']);
        await act(async () => { root!.unmount(); });
        await open(sheet);
        await openSlot('extraSkillIncrease', 5, 1);
        expect(all('.skill-increase-option.selected .skill-increase-name').map(e => e.textContent)).toEqual([extra]);
    });

    it('aumento di abilità al 7° su un\'abilità Esperta (tetto Maestro)', async () => {
        await open(investigator());
        // un'abilità Esperta prima dell'aumento: al 7° passa a Maestra, il grado massimo del livello
        const { result, pick } = await increaseWindow(7, undefined, 'expert');
        expect(result.changed).toBe(true);
        expect(page().skills.find(s => s.name === pick)?.proficiency).toBe('master');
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

    const abpOn = (sheet: Character): Character => ({ ...sheet, level: 20, variantRules: { ...sheet.variantRules, automaticBonusProgression: true }, abpSkillChoices: abpPicks() });
    const monk = (): Character => ({ ...rider(), classId: getClassIdByName('Monk')!, level: 15, monkPathToPerfection: undefined, classSpecializationId: undefined });

    it.each([
        ['fighterWeaponGroup'],
        ['fighterWarriorOfLegend'],
        ['fighterWeaponLegend'],
    ] as const)('%s: il valore scelto è quello salvato nel suo campo', async kind => {
        const { result, values } = await choose(dualClass(), kind);
        const field = { fighterWeaponGroup: result.fighterWeaponGroup, fighterWarriorOfLegend: result.fighterWarriorOfLegend ?? 'none', fighterWeaponLegend: result.fighterWeaponLegendGroup }[kind];
        expect(values[0]).not.toBe('');
        expect(field).toBe(values[0]);
    });

    it.each([[7], [11], [15]] as const)('cammino del monaco (livello %s): la scelta cambia le salvezze maestre e leggendarie', async level => {
        const { result, values } = await choose(monk(), 'monkPath', level);
        const index = level === 7 ? 0 : level === 11 ? 1 : 2;
        expect(result.monkPathToPerfection?.[index]).toBe(values[0]);
        // il terzo cammino (15°) porta al grado leggendario la salvezza che sceglie; il primo e il secondo, a maestro; l'altra resta esperta
        const [first, second, third] = result.monkPathToPerfection!;
        expect(result.monkPathToPerfection).toHaveLength(3);
        const expected = (save: string) => save === third ? 'legendary' : save === first || save === second ? 'master' : 'expert';
        expect(result.saves).toEqual({ fortitude: expected('fortitude'), reflex: expected('reflex'), will: expected('will') });
        // i conteggi indipendenti dalle scelte restituite: una salvezza Maestra e una Leggendaria (tre Sentieri uguali non li darebbero)
        const ranks = Object.values(result.saves);
        expect(ranks.filter(r => r === 'master')).toHaveLength(1);
        expect(ranks.filter(r => r === 'legendary')).toHaveLength(1);
        // la salvezza appena scelta ha il grado che le spetta (al 15° proprio leggendario)
        if (level === 15) expect(result.saves[values[0] as 'fortitude']).toBe('legendary');
        else expect(['master', 'legendary']).toContain(result.saves[values[0] as 'fortitude']);
    });

    // Le scelte che la finestra fa (l'ultima voce offerta) e i bonus di oggetto che il foglio ne ricava, a mano dalle regole
    // (base: 3° Acrobazia, 6° Atletica, 9° Acrobazia a +2, 13° e 15° l'unico +1 sale a +2 e nasce un nuovo +1, 17° un +2 a +3 e un nuovo +1).
    // Al 17° la scelta (Arcano) NON è la prima abilità idonea (Acrobazia): chi promuovesse sempre la prima passerebbe il confronto con sé stesso.
    it.each([
        [3, ['thievery'], { thievery: 1, athletics: 1, arcana: 1, nature: 1, society: 1 }],
        [9, ['athletics'], { acrobatics: 3, athletics: 2, arcana: 2, nature: 1, society: 1 }],
        [13, ['thievery'], { acrobatics: 3, athletics: 2, thievery: 2, nature: 1, society: 1 }],
        [17, ['arcana', 'thievery'], { acrobatics: 2, athletics: 2, arcana: 3, nature: 1, thievery: 1 }],
    ] as const)('potenziamento di abilità (ABP) al %s°, con la variante accesa: i bonus che ne risultano', async (level, wanted, items) => {
        const sheet = abpOn(dualClass());
        const { result, values } = await choose(sheet, 'abpSkill', level);
        expect(values).toEqual(wanted);
        // gli altri livelli restano com'erano, quello scelto ha le nuove scelte
        expect(result.abpSkillChoices).toEqual({ ...abpPicks(), [level]: wanted });
        // e il foglio, con la variante accesa, ne ricava i bonus di oggetto delle abilità (valori scritti a mano, non ricalcolati dalla stessa funzione)
        expect(abpItems(result)).toEqual(items);
    });

    it('ABP: la finestra del 9° esclude la scelta scaduta e richiede una nuova selezione', async () => {
        const sheet = { ...abpOn(dualClass()), level: 9 };
        const results: Character[] = [];
        root = createRoot(container);
        const show = async (character: Character) => act(async () => {
            root!.render(<CharacterChoiceModal kind="abpSkill" level={9} slotIndex={0} character={character}
                onCharacterUpdate={c => results.push(c)} onClose={() => {}} />);
        });
        await show(sheet);
        const select = all<HTMLSelectElement>('select.choice-select')[0];
        const confirm = container.querySelector<HTMLButtonElement>('.modal-footer .modal-btn-primary')!;
        expect(select.value).toBe('acrobatics');
        expect(confirm.disabled).toBe(false);
        // Anche un aggiornamento a finestra aperta deve invalidare la conferma.
        await show({ ...sheet, abpSkillChoices: { ...abpPicks(), 3: ['nature'] } });
        expect(all<HTMLOptionElement>('option', select).map(o => o.value)).toEqual(['', 'nature', 'athletics']);
        expect(select.value).toBe('');
        expect(confirm.disabled).toBe(true);
        await click(confirm);
        expect(results).toHaveLength(0);
        await setSelect(select, 'athletics');
        expect(confirm.disabled).toBe(false);
        await click(confirm);
        expect(abpItems(results[0])).toEqual({ nature: 1, athletics: 2 });
    });

    it('ABP: correggere una casella del 20° conserva la scelta inattiva in quella accanto', async () => {
        const sheet = { ...abpOn(dualClass()), abpSkillChoices: { ...abpPicks(), 20: ['acrobatics', 'nature', 'nature'] } };
        const { result } = await choose(sheet, 'abpSkill', 20, 1);
        expect(result.abpSkillChoices?.[20]).toEqual(['acrobatics', 'society', 'nature']);
        expect(getChoiceSlots(result, 'abpSkill', 20).map(s => s.value)).toEqual(['', 'society', '']);
        const restored = applyCharacterChoice(result, 'abpSkill', 17, ['arcana', 'society']);
        expect(getChoiceSlots(restored, 'abpSkill', 20).map(s => s.value)).toEqual(['acrobatics', 'society', '']);
        expect(abpItems(restored)).toEqual({ acrobatics: 3, athletics: 2, arcana: 3, nature: 1, society: 2 });
    });

    it('scelta di una sola casella (ABP, seconda del 20°): le altre due caselle del 20° restano', async () => {
        // le tre caselle del 20° già scelte: Arcano sale a +3, Società a +2 (da +1), una nuova abilità a +1
        const picks20 = ['arcana', 'society', 'stealth'];
        const sheet = abpOn(dualClass());
        const { result, values } = await choose({ ...sheet, abpSkillChoices: { ...abpPicks(), 20: picks20 } }, 'abpSkill', 20, 1);
        expect(values[1]).not.toBe('society');
        expect(result.abpSkillChoices?.[20]).toEqual(['arcana', values[1], 'stealth']);
        expect({ ...result.abpSkillChoices, 20: undefined }).toEqual({ ...abpPicks(), 20: undefined });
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

    it('Magical Experiment: le caselle dipendono dal beneficio, la finestra le mostra e le toglie, e si salva ciò che si vede', async () => {
        const experiment = backgrounds.find(b => b.name === 'Magical Experiment')!;
        const results: Character[] = [];
        root = createRoot(container);
        await act(async () => {
            root!.render(<CharacterChoiceModal kind="backgroundChoices" character={{ ...rider(), backgroundId: experiment.id, backgroundChoices: undefined }}
                onCharacterUpdate={c => results.push(c)} onClose={() => {}} />);
        });
        const selects = () => all<HTMLSelectElement>('select.choice-select');
        const set = async (index: number, value: string) => setSelect(selects()[index], value);
        expect(selects()).toHaveLength(1);
        await set(0, 'resistant-skin');
        expect(selects()).toHaveLength(3);
        expect(selects()[0].value).toBe('resistant-skin');
        await set(1, 'fire');
        await set(2, 'cold');
        // le due caselle hanno davvero accettato i valori (se ignorassero la modifica, i nascosti non si proverebbero)
        expect(selects().map(s => s.value)).toEqual(['resistant-skin', 'fire', 'cold']);
        await set(0, 'enhanced-senses');
        expect(selects()).toHaveLength(2);
        expect(selects()[0].value).toBe('enhanced-senses');
        await set(1, 'scent');
        expect(selects().map(s => s.value)).toEqual(['enhanced-senses', 'scent']);
        await click(container.querySelector('.modal-footer .modal-btn-primary')!);
        expect(results).toHaveLength(1);
        expect(results[0].backgroundChoices).toEqual({ magicalExperiment: 'enhanced-senses', magicalExperimentSense: 'scent' });
    });
});

describe('CharacterChoiceModal in italiano: titoli e nomi non sono chiavi né inglese', () => {
    const itDict = it_ as Record<string, string>;
    beforeEach(() => {
        seen.language = 'it';
        container = document.createElement('div');
        document.body.appendChild(container);
    });

    afterEach(async () => {
        seen.language = 'raw';
        if (root) await act(async () => { root!.unmount(); });
        root = null;
        container.remove();
        document.body.innerHTML = '';
    });

    const show = async (character: Character, kind: CharacterChoiceKind, level?: number) => {
        root = createRoot(container);
        await act(async () => { root!.render(<CharacterChoiceModal kind={kind} level={level} character={character} onCharacterUpdate={() => {}} onClose={() => {}} />); });
        const selects = all<HTMLSelectElement>('select.choice-select');
        return {
            title: container.querySelector('h2')!.textContent,
            options: selects.map(s => all<HTMLOptionElement>('option', s).slice(1).map(o => o.textContent ?? '')),
            values: selects.map(s => all<HTMLOptionElement>('option', s).slice(1).map(o => o.value)),
        };
    };
    // una chiave grezza: «choice.languages», ma anche una chiave Foundry come «PF2E.SpecificRule.MagicalExperiment.ResistantSkin»
    const rawKey = /^[A-Za-z][A-Za-z0-9]*(\.[A-Za-z0-9]+)+$/;

    it('titoli dal dizionario italiano, opzioni senza chiavi grezze', async () => {
        const sheet = { ...dualClass(), abpSkillChoices: abpPicks() };
        for (const [kind, key] of [['fighterWeaponGroup', 'choice.fighterWeaponGroup'], ['fighterWarriorOfLegend', 'choice.fighterWarriorOfLegend'], ['psychicSubconscious', 'choice.psychicSubconscious'], ['languages', 'choice.languages']] as const) {
            const shown = await show(kind === 'languages' ? investigator() : sheet, kind);
            expect(shown.title).toBe(itDict[key]);
            expect(shown.options.length).toBeGreaterThan(0);
            for (const text of shown.options.flat()) { expect(text).not.toBe(''); expect(text).not.toMatch(rawKey); }
            await act(async () => { root!.unmount(); }); root = null; container.innerHTML = '';
        }
    });

    it('i nomi vengono dalle tabelle italiane dei dati: gruppi di armi, menti subconsce, lingue, Guerriero Leggendario', async () => {
        // niente ripiego sull'inglese: ogni gruppo ha la sua voce nella tabella italiana e la finestra la mostra tale e quale
        const groups = await show(dualClass(), 'fighterWeaponGroup');
        expect(groups.values[0].length).toBeGreaterThan(5);
        groups.values[0].forEach((value, i) => {
            expect(WEAPON_GROUP_NAMES_IT[value]).toBeDefined();
            expect(groups.options[0][i]).toBe(WEAPON_GROUP_NAMES_IT[value]);
        });
        await act(async () => { root!.unmount(); }); root = null; container.innerHTML = '';
        // Il campo indica il significato della sigla, ogni opzione la mostra prima del nome italiano.
        const minds = await show(psychic(), 'psychicSubconscious');
        expect(container.querySelector('.choice-label')?.textContent).toContain(` · ${itDict['choice.keyAttribute']}`);
        // le sigle italiane attese, scritte a mano per ogni mente (Carisma = CAR, Intelligenza = INT), non lette dai dati dell'app
        const initials: Record<string, string> = { 'emotional-acceptance': 'CAR', 'gathered-lore': 'INT', 'precise-discipline': 'INT', 'wandering-reverie': 'CAR' };
        expect(minds.values[0].slice().sort()).toEqual(Object.keys(initials).sort());
        minds.values[0].forEach((value, i) => {
            const mind = PSYCHIC_SUBCONSCIOUS_MINDS.find(m => m.id === value)!;
            expect(minds.options[0][i]).toBe(`${initials[value]} · ${mind.nameIt}`);
        });
        await act(async () => { root!.unmount(); }); root = null; container.innerHTML = '';
        // ogni lingua col suo nome italiano (e la rarità), senza ripiego; almeno una ha un nome diverso dall'inglese
        const languages = await show(investigator(), 'languages');
        expect(languages.values[0].length).toBeGreaterThan(5);
        languages.values[0].forEach((value, i) => {
            const info = getLanguageInfo(value)!;
            expect(info.nameIt).toBeDefined();
            expect(languages.options[0][i].startsWith(info.nameIt!)).toBe(true);
        });
        expect(languages.values[0].some(value => getLanguageInfo(value)!.nameIt !== getLanguageInfo(value)!.name)).toBe(true);
        await act(async () => { root!.unmount(); }); root = null; container.innerHTML = '';
        const legend = await show(dualClass(), 'fighterWarriorOfLegend');
        expect([...legend.options[0]].sort()).toEqual(['none', 'bludgeoning', 'piercing', 'slashing'].map(v => itDict[`choice.fighterWarriorOfLegend.${v}`]).sort());
    });

    it('ABP: la Sapienza salvata è selezionata e confermabile con il nome italiano anche in anteprima', async () => {
        const base = fixture('FL8-monaco-perfezione-L5');
        const sheet = { ...base, level: 9, variantRules: { ...base.variantRules, automaticBonusProgression: true },
            abpSkillChoices: { 3: ['Warfare Lore'], 6: ['athletics'], 9: ['Warfare Lore'] } };
        for (const level of [3, 9]) {
            const shown = await show(sheet, 'abpSkill', level);
            expect(shown.options[0].filter(name => name === 'Sapienza (Guerra)')).toHaveLength(1);
            expect(all<HTMLSelectElement>('select.choice-select')[0].value).toBe('warfare lore');
            expect(container.querySelector('.modal-content strong')?.textContent).toContain(`Sapienza (Guerra) +${level === 3 ? 1 : 2}`);
            expect(container.querySelector<HTMLButtonElement>('.modal-footer .modal-btn-primary')!.disabled).toBe(false);
            await act(async () => { root!.unmount(); }); root = null;
        }
    });

    it('cammino del monaco: le salvezze col nome italiano; ABP: abilità col nome italiano', async () => {
        const monkShown = await show(dualClass(), 'monkPath', 7);
        expect(monkShown.title).toBe(`${itDict['choice.monkPath']} (${itDict['character.level']} 7)`);
        expect([...monkShown.options[0]].sort()).toEqual(['fortitude', 'reflex', 'will'].map(s => itDict[`choice.${s}`]).sort());
        await act(async () => { root!.unmount(); }); root = null; container.innerHTML = '';
        const abp = await show({ ...dualClass(), abpSkillChoices: abpPicks() }, 'abpSkill', 3);
        const skillsIt = allSkills.filter(s => s.id !== 'lore').map(s => s.nameIt ?? s.name);
        expect([...abp.options[0]].sort()).toEqual([...skillsIt].sort());
        expect(abp.options[0]).not.toContain('Acrobatics');
    });

    it('scelte del retaggio e del background: i nomi delle opzioni sono quelli italiani dei dati', async () => {
        const dragon = await show(fixture('I4e-sangue-di-drago-forma-L18'), 'heritageChoices');
        expect(dragon.title).toBe(itDict['choice.heritageChoices']);
        expect(dragon.options[0].length).toBeGreaterThan(10);
        for (const text of dragon.options.flat()) expect(text).not.toMatch(rawKey);
        // un nome noto, con la sua traduzione (foundryChoiceLabelGuard.test.ts: PF2E.Dragon.Adamantine → Adamantino)
        expect(dragon.options[0]).toContain('Adamantino');
        expect(dragon.options[0]).not.toContain('Adamantine');
        await act(async () => { root!.unmount(); }); root = null; container.innerHTML = '';
        const experiment = backgrounds.find(b => b.name === 'Magical Experiment')!;
        const shown = await show({ ...rider(), backgroundId: experiment.id, backgroundChoices: undefined }, 'backgroundChoices');
        expect(shown.title).toBe(itDict['choice.backgroundChoices']);
        // i tre benefici, con i nomi di src/data/translations.ts (PF2E.SpecificRule.MagicalExperiment.*)
        expect([...shown.options[0]].sort()).toEqual(['Pelle Resistente', 'Sensi Potenziati', 'Telepatia al Tocco']);
        for (const text of shown.options[0]) expect(text).not.toMatch(rawKey);
    });
});

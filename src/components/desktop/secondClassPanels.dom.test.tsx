// @vitest-environment happy-dom
/**
 * Classe Doppia (Gamemastery Guide p. 192, «add everything from each class [...] class features»): pannelli e lettori della scheda
 * davanti a un Guerriero con la seconda classe. Ogni caso ha il controllo sulla stessa classe presa come prima classe.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../../types/character';
import { getFeats, getHeritages } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { applySecondaryClassModalUpdate, secondaryClassModalView } from '../../utils/secondaryClassView';
import { getOracleCurseSummary, increaseCurseboundValue } from '../../utils/oracleCurse';
import { getAllRevelationSpells } from '../../utils/oracleSimpleFeats';
import { calculateConstructStats } from '../../utils/inventorConstruct';
import { getFamiliarAbilityLimit } from '../../utils/runesmithFamiliar';
import { computeBattleFormView } from '../../utils/battleFormView';
import { ImpulsePanel } from './ImpulsePanel';
import { RestModal } from './RestModal';
import { CraftingPanel } from './CraftingPanel';
import { WeaponsPanel } from './WeaponsPanel';
import { SheetTabContent } from './SheetTabContent';
import { settleSheetPanels, unmountSheet } from './sheetPanelTestUtils';
import { buildLevelSections } from './levelSections';
import { FighterModal } from './FighterModal';
import { CharacterChoiceModal } from './CharacterChoiceModal';
import { applyCharacterChoice } from '../../utils/choiceActions';
import { getCommanderTactics } from '../../utils/commanderTactics';
import { classes } from '../../data';
import { getBombOwnModifiers } from '../../utils/bombOwnDamage';
import { getArmor, getGear, getSpells } from '../../data/pf2e-loader';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { getKineticistPlanChoices } from '../../utils/kineticistPlanChoices';
import { applyCursedDamageDoomed } from '../../utils/fighterWarriorOfLegend';
import { getKineticistJunctionSkillTraining } from '../../utils/recalcAbilitiesSkills';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { FeatBrowser } from './FeatBrowser';
import { wearsInnovationArmor } from '../../utils/classFeatureChoices';
import { getClassIdByName } from '../../data/classMetadata';
import { getSpecializationsForClass } from '../../data/classSpecializations';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { initializeSpellcastingForClass } from '../../utils/spellcastingInitializer';
import { getCharacterActions } from '../../utils/characterActions';
import { hasCompanionSource, hasCraftingTab } from '../../utils/sheetTabs';
import { getEidolonType } from '../../utils/summonerEidolon';
import { filterAvailableFamiliarAbilities } from '../../utils/leshyFamiliar';
import { getInventorInnovation } from '../../utils/inventorInnovation';
import { getOracleCurseKey } from '../../utils/oracleCurseEffects';
import { getAdvancedAlchemyRemainingSlots } from '../../utils/alchemistQuickAlchemy';
import { characterHasImpulses } from './DesktopCharacterLayout';
import { getTactics } from '../../data/tactics';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Extra = Partial<Character>;

const specId = (cls: string, option: string): string => {
    const found = getSpecializationsForClass(getClassIdByName(cls)!).flatMap(type => type.options).find(o => o.name === option);
    if (!found) throw new Error(`specializzazione mancante: ${cls} ${option}`);
    return found.id;
};

function build(patch: Extra, level: number): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter(initializeSpellcastingForClass({
        ...c, id: 'doppia', level,
        abilityBoosts: { ...c.abilityBoosts, free: ['dex', 'con', 'wis', 'int'] },
        ...patch,
        variantRules: { ...c.variantRules, dualClass: !!patch.secondaryClassId, ...patch.variantRules },
    } as Character));
}

/** Guerriero + `cls` (`on = false`: variante spenta, la seconda classe resta salvata) */
const second = (cls: string, option?: string, extra: Extra = {}, level = 5, on = true): Character => build({
    classId: getClassIdByName('Fighter')!,
    secondaryClassId: getClassIdByName(cls)!,
    ...(option ? { secondaryClassSpecializationId: specId(cls, option) } : {}),
    ...extra,
    ...(on ? {} : { variantRules: { ...createEmptyCharacter().variantRules, dualClass: false } }),
}, level);

/** `cls` come unica classe: il riferimento */
const first = (cls: string, option?: string, extra: Extra = {}, level = 5): Character => build({
    classId: getClassIdByName(cls)!,
    ...(option ? { classSpecializationId: specId(cls, option) } : {}),
    ...extra,
}, level);

const actionNames = (c: Character) => getCharacterActions(c, 'en').map(a => a.name);

describe('triage: lettori dal personaggio intero', () => {
    it.each([
        ['Kineticist', 'Channel Elements'],
        ['Thaumaturge', 'Exploit Vulnerability'],
        ['Inventor', 'Overdrive'],
        ['Alchemist', 'Quick Alchemy'],
        ['Summoner', 'Act Together'],
        ['Commander', 'Alley-Oop'],
    ])('azioni di classe: %s ha «%s»', (cls, action) => {
        // le tattiche del Comandante compaiono solo se preparate
        const tactic = cls === 'Commander' ? getTactics().find(x => x.name === action)!.id : undefined;
        const extra: Extra = tactic ? { tactics: { known: [tactic], prepared: [tactic] } } : {};
        const level = tactic ? 7 : undefined; // Alley-Oop requires Expert Tactician
        expect(actionNames(first(cls, undefined, extra, level)), 'riferimento').toContain(action);
        expect(actionNames(second(cls, undefined, extra, level))).toContain(action);
    });

    it('Nudging Whisper arriva da Palace Echoes Kitsune e Shed Spirit da Spirit Familiar, anche con due classi', () => {
        const heritageId = getHeritages().find(h => h.name === 'Palace Echoes Kitsune')!.id;
        for (const make of [first, second]) {
            expect(actionNames(make('Oracle'))).not.toContain('Nudging Whisper');
            expect(actionNames(make('Oracle', undefined, { heritageId }))).toContain('Nudging Whisper');
            expect(actionNames(make('Witch', undefined, {}, 8))).not.toContain('Shed Spirit');
            const familiar = feat('Spirit Familiar (Witch)', 8, make === first ? 'class' : 'secondClass');
            expect(actionNames(make('Witch', undefined, { feats: [familiar] }, 8))).toContain('Shed Spirit');
        }
    });

    it('linguetta Impulsi', () => {
        expect(characterHasImpulses(first('Kineticist'))).toBe(true);
        expect(characterHasImpulses(second('Kineticist'))).toBe(true);
    });

    it.each(['Summoner', 'Witch'])('linguetta Compagni: %s', cls => {
        expect(hasCompanionSource(first(cls))).toBe(true);
        expect(hasCompanionSource(second(cls))).toBe(true);
    });

    it.each(['Alchemist', 'Inventor'])('linguetta Artigianato: %s', cls => {
        expect(hasCraftingTab(first(cls))).toBe(true);
        expect(hasCraftingTab(second(cls))).toBe(true);
    });

    it('eidolon del Evocatore', () => {
        expect(getEidolonType(first('Summoner', 'Dragon Eidolon'))?.id).toBe('dragon');
        expect(getEidolonType(second('Summoner', 'Dragon Eidolon'))?.id).toBe('dragon');
    });

    it('capacità del famiglio del patrono (Strega)', () => {
        const patron = [{ id: 'fam-familiar-of-test' }];
        expect(filterAvailableFamiliarAbilities(first('Witch'), patron)).toHaveLength(1);
        expect(filterAvailableFamiliarAbilities(second('Witch'), patron)).toHaveLength(1);
    });

    it('innovazione dell\'Inventore', () => {
        expect(getInventorInnovation(first('Inventor', 'Weapon Innovation'))?.id).toBe('weapon');
        expect(getInventorInnovation(second('Inventor', 'Weapon Innovation'))?.id).toBe('weapon');
    });

    it('maledizione dell\'Oracolo: chiave del mistero e stato dal ricalcolo', () => {
        expect(getOracleCurseKey(first('Oracle', 'Flames'))).toBe('flames');
        expect(getOracleCurseKey(second('Oracle', 'Flames'))).toBe('flames');
        expect(second('Oracle', 'Flames').oracleCurse).toBeDefined();
    });

    it('Parare con lo Scudo dell\'implemento Scudo (Taumaturgo)', () => {
        const extra = { thaumaturgeImplements: { implements: ['shield'] } } as unknown as Extra;
        const block = (c: Character) => c.feats.some(f => f.featId === 'shield-block' && f.grantedBy?.includes('thaumaturge'));
        expect(block(first('Thaumaturge', undefined, extra))).toBe(true);
        // Con il Mago come prima classe: il Guerriero avrebbe già Parare con lo Scudo per conto suo
        const doubled = (on: boolean) => second('Thaumaturge', undefined, { classId: getClassIdByName('Wizard')!, ...extra }, 5, on);
        expect(block(doubled(true))).toBe(true);
        expect(block(doubled(false)), 'variante spenta').toBe(false);
    });

    it('alchimia avanzata: slot giornalieri', () => {
        const ref = getAdvancedAlchemyRemainingSlots(first('Alchemist', 'Bomber'));
        expect(ref).toBeGreaterThan(0);
        expect(getAdvancedAlchemyRemainingSlots(second('Alchemist', 'Bomber'))).toBe(ref);
    });
});

/** Talento come lo salva lo slot della seconda classe (`slotType: 'secondClass'`); `class` per il riferimento a classe unica */
const feat = (name: string, level: number, slotType: 'secondClass' | 'class' = 'secondClass'): CharacterFeat => {
    const found = getFeats().find(f => f.name === name);
    if (!found) throw new Error(`talento mancante: ${name}`);
    return { featId: found.rawId || found.id, level, source: 'class', slotType } as CharacterFeat;
};
const skillRank = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency;

describe('effetti a valle: seconda classe, variante spenta', () => {
    it('azioni di classe: con la variante spenta non ci sono', () => {
        expect(actionNames(second('Inventor', undefined, {}, 5, false))).not.toContain('Overdrive');
    });

    it('linguette Impulsi e Compagni: con la variante spenta non ci sono', () => {
        expect(characterHasImpulses(second('Kineticist', undefined, {}, 5, false))).toBe(false);
        expect(hasCompanionSource(second('Summoner', undefined, {}, 5, false))).toBe(false);
    });

    it('Taumaturgo: incremento di abilità di Competenza Taumaturgica e abilità del Tomo', () => {
        const increase = { thaumaturgeImplements: { implements: [], extraSkillIncreases: ['Arcana', ''] } } as unknown as Extra;
        expect(skillRank(second('Thaumaturge', undefined, increase, 9), 'Arcana'))
            .toBe(skillRank(first('Thaumaturge', undefined, increase, 9), 'Arcana'));
        expect(skillRank(second('Thaumaturge', undefined, increase, 9), 'Arcana')).not.toBe('untrained');
        const tome = { thaumaturgeImplements: { implements: [], tomeSkills: ['Nature', ''] } } as unknown as Extra;
        expect(skillRank(second('Thaumaturge', 'Tome', tome), 'Nature')).toBe('expert');
        expect(skillRank(second('Thaumaturge', 'Tome', tome, 5, false), 'Nature')).toBe('untrained');
    });

    it('Oracolo: Effusione Divina e maledizione scritta dalla vista della seconda classe', () => {
        const effusion = { feats: [feat('Divine Effusion', 18)] };
        expect(second('Oracle', 'Flames', effusion, 18).customResources?.map(r => r.id)).toContain('oracle-divine-effusion');
        const whole = second('Oracle', 'Flames');
        const cursed = recalculateCharacter(applySecondaryClassModalUpdate(whole, increaseCurseboundValue(secondaryClassModalView(whole)!, 1)));
        expect(cursed.classId).toBe(getClassIdByName('Fighter'));
        expect(cursed.oracleCurse?.curseboundValue).toBe(1);
        const ref = recalculateCharacter(increaseCurseboundValue(first('Oracle', 'Flames'), 1));
        const curse = (c: Character) => (c.buffs ?? []).filter(b => b.id.startsWith('oracle-curse')).map(b => `${b.selector}:${b.bonus}`);
        expect(curse(cursed)).toEqual(curse(ref));
    });

    it('Strega: numero di capacità del famiglio', () => {
        const ref = getFamiliarAbilityLimit(first('Witch', undefined, {}, 6));
        expect(getFamiliarAbilityLimit(second('Witch', undefined, {}, 6))).toBe(ref);
        expect(getFamiliarAbilityLimit(second('Witch', undefined, {}, 6, false))).toBeLessThan(ref);
    });

    it('Cineticista: impulsi bloccati in forma da battaglia e lingua di Voce degli Elementi', () => {
        const bear = { formId: 'gQnDKDeBTtjwOWAk', rank: 2, source: 'spell' as const };
        expect(computeBattleFormView(second('Kineticist'), bear)!.flags.impulsesBlocked).toBe(true);
        expect(computeBattleFormView(second('Kineticist', undefined, {}, 5, false), bear)!.flags.impulsesBlocked).toBe(false);
        const voice = second('Kineticist', 'Air Gate', { feats: [feat('Voice of Elements', 2)] });
        expect((voice.languages ?? []).map(l => l.toLowerCase())).toContain('sussuran');
    });
});

/** Intelligenza 14 al 5° livello: lo schizzo del Dinamitardo (mod. di Int) supera quello dell'oggetto */
const smart = (): Extra => {
    const boosts = createEmptyCharacter().abilityBoosts;
    return { abilityBoosts: { ...boosts, free: ['int', 'dex', 'con', 'wis'], levelUp: { 5: ['int', 'dex', 'con', 'wis'] } } };
};
const splash = (c: Character) => getBombOwnModifiers(c, { name: "Alchemist's Fire", group: 'bomb', damageType: 'fire', bombSplash: 1 })
    .find(m => m.id === 'bomb:splash')?.bonus;

/** Le voci ripetute di una lista */
const repeated = (values: string[]) => values.filter((v, i) => values.indexOf(v) !== i);

describe('niente doppioni sopra la strada generica dei privilegi (activeRules legge le due classi)', () => {
    it.each([
        ['Kineticist', 'Air Gate'],
        ['Thaumaturge', 'Tome'],
        ['Inventor', 'Armor Innovation'],
        ['Alchemist', 'Bomber'],
        ['Oracle', 'Flames'],
        ['Witch', undefined],
        ['Summoner', 'Dragon Eidolon'],
        ['Commander', undefined],
    ])('%s: azioni, talenti concessi, lingue, bonus e resistenze una volta sola', (cls, option) => {
        const got = second(cls, option, { classId: getClassIdByName('Wizard')! }, 17);
        const ref = first(cls, option, {}, 17);
        expect(repeated(actionNames(got))).toEqual(repeated(actionNames(ref)));
        expect(repeated(got.feats.map(f => f.featId))).toEqual([]);
        expect(repeated(got.languages ?? [])).toEqual([]);
        expect(repeated((got.buffs ?? []).map(b => `${b.source}:${b.selector}:${b.bonus}`))).toEqual([]);
        expect(repeated((got.resistances ?? []).map(r => r.type))).toEqual([]);
    });
});

describe('lettori della specializzazione dietro i cancelli allargati', () => {
    it('Oracolo: riepilogo della maledizione e incantesimi di rivelazione col mistero della seconda classe', () => {
        const ref = first('Oracle', 'Flames');
        const got = second('Oracle', 'Flames');
        expect(getOracleCurseSummary(got)?.mysteryName).toBe(getOracleCurseSummary(ref)!.mysteryName);
        expect(getOracleCurseSummary(ref)!.mysteryName).toBeTruthy();
        expect(getAllRevelationSpells(ref).length).toBeGreaterThan(0);
        expect(getAllRevelationSpells(got)).toEqual(getAllRevelationSpells(ref));
    });

    it('Taumaturgo: Dondolare il Turibolo con l\'Incensiere della seconda classe', () => {
        expect(actionNames(second('Thaumaturge', 'Censer'))).toContain('Swing the Censer');
        expect(actionNames(second('Thaumaturge', 'Tome'))).not.toContain('Swing the Censer');
    });

    it('Investigatore: solo l\'azione della metodologia scelta', () => {
        const names = actionNames(second('Investigator', 'Interrogation'));
        expect(names).toContain('Pointed Question');
        expect(names).not.toContain('Quick Tincture');
    });

    it('Inventore: il costrutto della seconda classe ha le sue statistiche', () => {
        expect(calculateConstructStats(second('Inventor', 'Construct Innovation'))).toBeDefined();
        expect(calculateConstructStats(second('Inventor', 'Construct Innovation', {}, 5, false))).toBeUndefined();
    });
});

describe('Inventore seconda classe: armatura d\'innovazione', () => {
    it('la Tuta Potenziata indossata è l\'armatura d\'innovazione', () => {
        const suit = getArmor().find(a => a.name === 'Power Suit')!;
        const worn = (c: Character) => wearsInnovationArmor({ ...c, equippedArmor: suit.id });
        expect(worn(first('Inventor', 'Armor Innovation'))).toEqual({ worn: true, suit: 'power-suit' });
        expect(worn(second('Inventor', 'Armor Innovation'))).toEqual({ worn: true, suit: 'power-suit' });
        expect(worn(second('Inventor', 'Armor Innovation', {}, 5, false))).toEqual({ worn: false });
    });
});

describe('Alchimista seconda classe: campo di ricerca e bombe', () => {
    it('lo schizzo segue il Dinamitardo della seconda classe', () => {
        const ref = splash(first('Alchemist', 'Bomber', smart()));
        expect(ref).toBe(2);
        expect(splash(second('Alchemist', 'Bomber', smart()))).toBe(ref);
        expect(splash(second('Alchemist', 'Bomber', smart(), 5, false)), 'variante spenta').toBe(1);
    });
});

describe('pannelli veri con la seconda classe', () => {
    let container: HTMLDivElement;
    let root: Root;
    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem('pf2e-language', 'en');
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await unmountSheet(root);
        container.remove();
        localStorage.clear();
    });
    const render = (element: ReactElement) => act(async () => {
        root.render(<LanguageProvider><DiceRollerProvider>{element}</DiceRollerProvider></LanguageProvider>);
    });
    const impulses = async (c: Character) => {
        await render(<ImpulsePanel character={c} onCharacterUpdate={() => undefined} />);
        return { blasts: container.querySelectorAll('.blast-dice-btn.attack').length, text: container.textContent ?? '' };
    };

    it('pannello Impulsi: Esplosione dell\'elemento ed Extract Element della seconda classe', async () => {
        const ref = await impulses(first('Kineticist', 'Fire Gate'));
        expect(ref.blasts).toBeGreaterThan(0);
        expect(ref.text).toContain('Extract Element');
        const got = await impulses(second('Kineticist', 'Fire Gate'));
        expect(got.blasts).toBe(ref.blasts);
        expect(got.text).toContain('Extract Element');
        expect((await impulses(second('Kineticist', 'Fire Gate', {}, 5, false))).blasts).toBe(0);
    });

    it('Artigianato: gli oggetti giornalieri rispettano gli slot dell\'alchimia avanzata della seconda classe', async () => {
        const item = getGear().find(g => g.level === 1 && g.traits.includes('alchemical') && g.traits.includes('consumable'))!;
        const base = second('Alchemist', 'Bomber');
        const max = getAdvancedAlchemyRemainingSlots(base);
        const click = async (quantity: number) => {
            const updates: Character[] = [];
            const c = { ...base, formulas: [item.id], crafting: { projects: [], dailyItems: [{ id: item.id, quantity }] } };
            await render(<CraftingPanel character={c} onCharacterUpdate={u => updates.push(u)} />);
            await act(async () => { (container.querySelector('#crafting-daily-tab') as HTMLButtonElement).click(); });
            const add = container.querySelector(`#daily-item-add-${item.id}`) as HTMLButtonElement;
            expect(add, 'pulsante +').toBeTruthy();
            await act(async () => { add.click(); });
            return updates;
        };
        const free = await click(max - 1);
        expect(free.at(-1)?.crafting?.dailyItems?.[0].quantity).toBe(max);
        expect(free.at(-1)?.classId).toBe(getClassIdByName('Fighter'));
        expect(await click(max), 'slot finiti').toEqual([]);
    });

    it('Artigianato: al limite degli slot il «+» degli oggetti giornalieri è disattivato e spiega perché', async () => {
        const item = getGear().find(g => g.level === 1 && g.traits.includes('alchemical') && g.traits.includes('consumable'))!;
        const base = second('Alchemist', 'Bomber');
        const max = getAdvancedAlchemyRemainingSlots(base);
        const addButton = async (quantity: number) => {
            const c = { ...base, formulas: [item.id], crafting: { projects: [], dailyItems: [{ id: item.id, quantity }] } };
            await render(<CraftingPanel character={c} onCharacterUpdate={() => {}} />);
            await act(async () => { (container.querySelector('#crafting-daily-tab') as HTMLButtonElement).click(); });
            return container.querySelector(`#daily-item-add-${item.id}`) as HTMLButtonElement;
        };
        const room = await addButton(max - 1);
        expect(room.disabled, 'con uno slot libero').toBe(false);
        expect(room.getAttribute('title')).toBeNull();
        const full = await addButton(max);
        expect(full.disabled, 'slot finiti').toBe(true);
        expect(full.getAttribute('title') ?? '').not.toBe('');
    });

    it('Artigianato: ogni motivo del «+» disattivato ha il suo messaggio (livello abbassato ≠ slot finiti), in EN e IT', async () => {
        const gear = getGear().filter(g => g.traits.includes('alchemical') && g.traits.includes('consumable'));
        const low = gear.find(g => g.level === 1)!;
        const high = gear.find(g => g.level === 5)!;
        const al5 = first('Alchemist', 'Bomber', {}, 5);
        const addState = async (c: Character, id: string) => {
            await render(<CraftingPanel character={c} onCharacterUpdate={() => undefined} />);
            await act(async () => { (container.querySelector('#crafting-daily-tab') as HTMLButtonElement).click(); });
            return container.querySelector(`#daily-item-add-${id}`) as HTMLButtonElement;
        };
        const forms = [low.id, high.id];
        // Il livello è sceso a 3: l'oggetto di 5° non è più idoneo, anche se gli slot sono liberi
        const lowered = { ...al5, level: 3, formulas: forms, crafting: { projects: [], dailyItems: [{ id: high.id, quantity: 1 }] } };
        expect(getAdvancedAlchemyRemainingSlots(lowered)).toBeGreaterThan(0);
        const notEligible = await addState(lowered, high.id);
        expect(notEligible.disabled).toBe(true);
        const hint = notEligible.getAttribute('title');
        expect([en['crafting.dailyNotEligible'], itDict['crafting.dailyNotEligible']]).toContain(hint);
        // Slot finiti con un oggetto idoneo: un altro messaggio
        const max = getAdvancedAlchemyRemainingSlots({ ...al5, formulas: forms });
        const full = await addState({ ...al5, formulas: forms, crafting: { projects: [], dailyItems: [{ id: low.id, quantity: max }] } }, low.id);
        expect(full.disabled).toBe(true);
        expect([en['crafting.dailyLimitReached'], itDict['crafting.dailyLimitReached']]).toContain(full.getAttribute('title'));
        expect(full.getAttribute('title')).not.toBe(hint);
        for (const key of ['crafting.dailyNotEligible', 'crafting.dailyLimitReached', 'crafting.dailyHerbalFull', 'crafting.dailyHerbalIneligible']) {
            expect(en[key as keyof typeof en], `EN ${key}`).toBeTruthy();
            expect(itDict[key as keyof typeof itDict], `IT ${key}`).toBeTruthy();
        }
    });

    it('Armi e Azioni: le tattiche del Comandante seconda classe si vedono e si preparano', async () => {
        const known = getCommanderTactics().filter(tactic => tactic.tier === 'basic').slice(0, 2).map(tactic => tactic.id);
        const withFolio = (on: boolean): Character => ({ ...second('Commander', undefined, {}, 5, on), tactics: { known, prepared: [] } });
        let updated: Character | undefined;
        await render(<WeaponsPanel character={withFolio(true)} onCharacterUpdate={u => { updated = u; }} />);
        const slot = container.querySelector('.commander-tactics-section .tactic-slot') as HTMLElement;
        expect(slot, 'tattica nel pannello Armi').toBeTruthy();
        await act(async () => { slot.click(); });
        expect(updated?.tactics?.prepared).toHaveLength(1);
        expect(updated?.classId).toBe(getClassIdByName('Fighter'));
        await render(<WeaponsPanel character={withFolio(false)} onCharacterUpdate={() => undefined} />);
        expect(container.querySelector('.commander-tactics-section'), 'variante spenta').toBeNull();

        const tab = (c: Character) => render(<SheetTabContent activeTab="actions" activeDetailsTab="biography" onDetailsTabChange={() => undefined}
            character={c} onCharacterUpdate={() => undefined} ac={20} formTabVisible={false} isBarbarian={false} onAddGear={() => undefined}
            onActionClick={() => undefined} onTogglePreparedTactic={() => undefined} onDeitySelect={() => undefined} />);
        await tab(withFolio(true));
        await settleSheetPanels();
        await vi.waitFor(() => expect(container.querySelector('.tactics-panel')).toBeTruthy(), { timeout: 15000 });
    });

    it('livello: il folio delle tattiche si sceglie anche con il Comandante seconda classe', () => {
        const rows = (c: Character) => buildLevelSections({
            character: c, t: key => key, language: 'en', getName: entity => entity.name, choiceSummary: () => '', ancestryName: '', className: '',
            secondaryClassName: null, backgroundName: '', heritageName: '', selectedAncestry: undefined, selectedBackground: undefined,
            selectedClass: classes.find(k => k.id === c.classId), onOpenSelection: () => {}, openChoiceModal: () => {},
        }).flatMap(section => section.choices).filter(choice => choice.type === 'tactics').map(choice => choice.id);
        expect(rows(first('Commander'))).toContain('tactics1');
        expect(rows(second('Commander'))).toContain('tactics1');
        expect(rows(second('Commander', undefined, {}, 5, false))).toEqual([]);
    });

    it('livello: il primo maleficio si sceglie nel piano anche con la Strega seconda classe', () => {
        const slot = (c: Character) => getFeaturePlanChoices(c, { t: key => key, language: 'en', getName: entity => entity.name }).find(s => s.id === 'witch-hex');
        const hexes = (c: Character) => (c.spellcasting?.focusSpells ?? []).map(id => getSpells().find(s => s.id === id)?.name);
        expect(slot(first('Witch'))!.parentId).toBe('class');
        const c = second('Witch');
        expect(slot(c)!.parentId).toBe('secondaryClass');
        expect(hexes(c)).toContain("Patron's Puppet");
        const chosen = recalculateCharacter(slot(c)!.select(c, 'phase-familiar'));
        expect(chosen.classId).toBe(getClassIdByName('Fighter'));
        expect(hexes(chosen)).toContain('Phase Familiar');
        expect(hexes(chosen)).not.toContain("Patron's Puppet");
        expect(slot(second('Witch', undefined, {}, 5, false))).toBeUndefined();
    });

    /** Le righe del piano come `id@livello` */
    const plan = (c: Character, language: 'it' | 'en' = 'en') => buildLevelSections({
        character: c, t: key => (language === 'it' ? itDict : en)[key] ?? key, language, getName: entity => entity.name, choiceSummary: () => '', ancestryName: '', className: '',
        secondaryClassName: null, backgroundName: '', heritageName: '', selectedAncestry: undefined, selectedBackground: undefined,
        selectedClass: classes.find(k => k.id === c.classId), onOpenSelection: () => {}, openChoiceModal: () => {},
    });
    const planRows = (c: Character) => plan(c).flatMap(section => section.choices.map(choice => `${choice.id}@${section.level}`));
    const wizardAnd = (cls: string, extra: Extra = {}, level = 15, on = true) => build({
        classId: getClassIdByName('Wizard')!, secondaryClassId: getClassIdByName(cls)!, ...extra,
        ...(on ? {} : { variantRules: { ...createEmptyCharacter().variantRules, dualClass: false } }),
    }, level);

    it('livello: gruppo d\'armi del Guerriero seconda classe, con effetto', () => {
        const rows = planRows(wizardAnd('Fighter'));
        expect(rows).toContain('choice-fighterWeaponGroup-5-0@5');
        expect(rows).toContain('choice-fighterWeaponLegend-13-0@13');
        for (const c of [wizardAnd('Fighter'), first('Fighter', undefined, {}, 15)]) {
            expect(planRows(c).filter(r => r.startsWith('choice-fighterWarriorOfLegend'))).toEqual(['choice-fighterWarriorOfLegend-1-0@1']);
        }
        const group = (c: Character) => c.weaponProficiencies?.find(p => p.category.includes('sword') && !p.category.includes('advanced'))?.proficiency;
        expect(group(wizardAnd('Fighter', { fighterWeaponGroup: 'sword' }, 5))).toBe('master');
        expect(planRows(wizardAnd('Fighter', {}, 15, false)).filter(r => r.startsWith('choice-fighter'))).toEqual([]);
    });

    it('Guerriero Leggendario: nessuna scelta di gruppo nel piano, anche futuro e in entrambi gli ordini', () => {
        const groups = (c: Character) => planRows(c).filter(r => r.startsWith('choice-fighterWeapon'));
        for (const plain of [first('Fighter', undefined, {}, 1), second('Wizard'), wizardAnd('Fighter')]) {
            const legend = applyCharacterChoice(plain, 'fighterWarriorOfLegend', 1, ['piercing']);
            expect(planRows(legend)).toContain('choice-fighterWarriorOfLegend-1-0@1');
            expect(groups(legend)).toEqual([]);
            expect(groups(applyCharacterChoice(legend, 'fighterWarriorOfLegend', 1, ['none']))).toEqual([
                'choice-fighterWeaponGroup-5-0@5', 'choice-fighterWeaponLegend-13-0@13',
            ]);
        }
    });

    it('i dettagli di Maestria e Leggenda del Guerriero Leggendario indicano entrambi i gruppi senza chiedere scelte', () => {
        const c = first('Fighter', undefined, { fighterWarriorOfLegend: 'slashing' }, 13);
        for (const lang of ['it', 'en'] as const) {
            const rows = plan(c, lang).flatMap(s => s.choices).filter(r =>
                ['classFeature-Fighter Weapon Mastery-5', 'classFeature-Weapon Legend-13'].includes(r.id));
            expect(rows).toHaveLength(2);
            for (const row of rows) {
                expect(row.description).toMatch(lang === 'it' ? /lance.*armi in asta/i : /spears.*polearms/i);
                expect(row.description).not.toMatch(/scegli|choose|select one/i);
            }
        }
    });

    /** I testi dei privilegi delle armature nel piano, senza i tag; `rank`: Expertise o Mastery */
    const armorTexts = (c: Character, lang: 'it' | 'en') => Object.fromEntries(['Expertise', 'Mastery'].map(name => [name,
        plan(c, lang).flatMap(s => s.choices).find(r => r.id.startsWith(`classFeature-Armor ${name}-`))?.description?.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()]));
    /** «armatura pesante» fra i gradi che aumentano (la specializzazione dell'armatura è un'altra frase) */
    const RAISES_HEAVY = { it: /leggera, media e pesante/, en: /light, medium, and heavy armor/ };
    const ONLY_LIGHT_MEDIUM = {
        it: /armatura leggera, l'armatura media e la difesa senza armatura aumentano a (esperto|maestro)/,
        en: /light armor, medium armor, and unarmored defense increase to (expert|master)/,
    };

    it('Guerriero Leggendario: Esperienza e Maestria con le Armature non aumentano l\'armatura pesante; tolto l\'archetipo, come prima', () => {
        const plain = first('Fighter', undefined, {}, 17);
        const legend = applyCharacterChoice(plain, 'fighterWarriorOfLegend', 1, ['slashing']);
        for (const lang of ['it', 'en'] as const) {
            for (const text of Object.values(armorTexts(legend, lang))) {
                expect(text).toMatch(ONLY_LIGHT_MEDIUM[lang]);
                expect(text).not.toMatch(RAISES_HEAVY[lang]);
            }
            // La regola limita solo i gradi: gli effetti di specializzazione restano
            expect(armorTexts(legend, lang).Expertise).toMatch(lang === 'it' ? /specializzazione dell'armatura/ : /armor specialization effects/);
            for (const text of Object.values(armorTexts(plain, lang))) expect(text).toMatch(RAISES_HEAVY[lang]);
            expect(armorTexts(applyCharacterChoice(legend, 'fighterWarriorOfLegend', 1, ['none']), lang)).toEqual(armorTexts(plain, lang));
        }
        expect(legend.armorProficiencies?.some(p => p.category === 'heavy')).toBe(false);
    });

    it('Guerriero Leggendario in Classe Doppia: ogni classe tiene il suo testo delle armature, in entrambi gli ordini', () => {
        const pair = (a: string, b: string, legend = true) => build({
            classId: getClassIdByName(a)!, secondaryClassId: getClassIdByName(b)!, ...(legend ? { fighterWarriorOfLegend: 'slashing' as const } : {}),
        }, 19);
        for (const lang of ['it', 'en'] as const) {
            const [fighter, champion, barbarian] = lang === 'it' ? ['Guerriero', 'Campione, Comandante', 'Barbaro'] : ['Fighter', 'Champion, Commander', 'Barbarian'];
            /** Il paragrafo di una classe nel testo comune */
            const part = (text: string | undefined, label: string) => text!.split(new RegExp(`(?=${fighter} |${champion} |${barbarian} )`)).find(p => p.startsWith(label));
            const first = armorTexts(pair('Fighter', 'Champion'), lang);
            const second = armorTexts(pair('Champion', 'Fighter'), lang);
            const plain = armorTexts(pair('Champion', 'Fighter', false), lang);
            expect(first.Expertise).toMatch(ONLY_LIGHT_MEDIUM[lang]);
            expect(second.Expertise).toBe(plain.Expertise);
            for (const text of [first.Mastery, second.Mastery]) {
                expect(part(text, fighter)).toMatch(ONLY_LIGHT_MEDIUM[lang]);
                expect(part(text, fighter)).not.toMatch(RAISES_HEAVY[lang]);
                expect(part(text, champion)).toBe(part(plain.Mastery, champion));
                expect(part(text, champion)).toMatch(RAISES_HEAVY[lang]);
            }
            const rage = armorTexts(pair('Barbarian', 'Fighter'), lang).Mastery;
            expect(part(rage, barbarian)).toBe(part(armorTexts(pair('Barbarian', 'Fighter', false), lang).Mastery, barbarian));
            expect(part(rage, fighter)).not.toMatch(RAISES_HEAVY[lang]);
        }
    });

    it('la panoramica del Guerriero come seconda classe mostra i gruppi fissi e ripristina le due scelte distinte', async () => {
        localStorage.setItem('pf2e-language', 'it');
        const c = wizardAnd('Fighter', { fighterWeaponGroup: 'sword', fighterWeaponLegendGroup: 'axe', fighterWarriorOfLegend: 'slashing' });
        const show = async (sheet: Character) => {
            await render(<FighterModal isOpen character={secondaryClassModalView(sheet)!} onClose={() => {}} onCharacterUpdate={() => {}} />);
            return document.querySelector('.fighter-modal-content .overview-tab')!.textContent!;
        };
        const text = await show(c);
        expect(text.match(/Lance, Armi in Asta/g)).toHaveLength(2);
        expect(text).not.toMatch(/Spade|Asce/);
        expect(text.split(itDict['builder.choicesInPlan'])).toHaveLength(2); // solo la scelta dell'archetipo
        expect(await show(applyCharacterChoice(c, 'fighterWarriorOfLegend', 1, ['none']))).toMatch(/Spade.*Asce/);
    });

    it('una finestra di gruppo rimasta aperta non offre più il selettore con il Guerriero Leggendario', async () => {
        const c = second('Wizard', undefined, { fighterWarriorOfLegend: 'piercing' }, 13);
        for (const kind of ['fighterWeaponGroup', 'fighterWeaponLegend'] as const) {
            await render(<CharacterChoiceModal kind={kind} character={c} onClose={() => {}} onCharacterUpdate={() => {}} />);
            expect(container.querySelector('.selection-modal')).toBeNull();
        }
    });

    /** Gli effetti del Guerriero Leggendario che si vedono sulla scheda */
    const legendMarks = (c: Character) => ({
        weakness: c.weaknesses?.find(w => w.type === 'slashing')?.value,
        diehard: c.feats.filter(f => f.featId === 'diehard').length,
        dedication: c.feats.filter(f => f.featId === 'warrior-of-legend-dedication').map(f => f.slotType),
        shieldBlock: c.feats.filter(f => f.featId === 'shield-block').length,
        heavy: c.armorProficiencies?.find(p => p.category === 'heavy')?.proficiency,
        spear: c.weaponProficiencies?.find(p => p.category.includes('spear') && !p.category.includes('advanced'))?.proficiency,
        athletics: skillRank(c, 'Athletics'),
        acrobatics: skillRank(c, 'Acrobatics'),
    });

    it('Guerriero Leggendario seconda classe: debolezza maledetta e Duro a Morire, solo a variante accesa', () => {
        const legend = wizardAnd('Fighter', { fighterWarriorOfLegend: 'slashing' }, 5);
        expect(legendMarks(legend)).toEqual({
            weakness: 2, diehard: 1, dedication: ['secondClass'], shieldBlock: 0, heavy: undefined, spear: 'master', athletics: 'trained', acrobatics: 'trained',
        });
        // La finestra del Guerriero scrive dalla vista della seconda classe: stessa scheda, e il suo tasto del danno maledetto
        const plain = wizardAnd('Fighter', {}, 5);
        const saved = recalculateCharacter(applySecondaryClassModalUpdate(plain, { ...secondaryClassModalView(plain)!, fighterWarriorOfLegend: 'slashing' }));
        expect(legendMarks(saved)).toEqual(legendMarks(legend));
        const doomed = applySecondaryClassModalUpdate(saved, applyCursedDamageDoomed(secondaryClassModalView(saved)!));
        expect(doomed.conditions).toContainEqual({ id: 'doomed', value: 2 });
        const toggle = (c: Character, on: boolean) => recalculateCharacter({ ...c, variantRules: { ...c.variantRules, dualClass: on } });
        const off = toggle(legend, false);
        expect(legendMarks(off)).toMatchObject({ weakness: undefined, diehard: 0, dedication: [], spear: undefined, athletics: 'untrained', acrobatics: 'untrained' });
        expect(legendMarks(toggle(off, true))).toEqual(legendMarks(legend));
        expect(planRows(wizardAnd('Fighter', {}, 5, false)).filter(r => r.startsWith('choice-fighterWarriorOfLegend'))).toEqual([]);
    });

    it('Guerriero Leggendario con il Campione: stessa scheda in qualunque ordine, il Campione non perde niente', () => {
        const pair = (a: string, b: string) => build({
            classId: getClassIdByName(a)!, secondaryClassId: getClassIdByName(b)!, fighterWarriorOfLegend: 'slashing',
        }, 5);
        const second = legendMarks(pair('Champion', 'Fighter'));
        expect(second).toMatchObject({ weakness: 2, diehard: 1, shieldBlock: 1, heavy: 'trained', spear: 'master' });
        const swapped = legendMarks(pair('Fighter', 'Champion'));
        expect({ ...swapped, dedication: [] }).toEqual({ ...second, dedication: [] });
        expect([second.dedication, swapped.dedication]).toEqual([['secondClass'], ['class']]);
    });

    it('livello: Sentiero della Perfezione del Monaco seconda classe, con effetto', () => {
        const rows = planRows(wizardAnd('Monk'));
        expect(rows).toEqual(expect.arrayContaining(['choice-monkPath-7-0@7', 'choice-monkPath-11-0@11', 'choice-monkPath-15-0@15']));
        expect(wizardAnd('Monk', { monkPathToPerfection: ['reflex', 'will', 'reflex'] }, 7).saves.reflex).toBe('master');
        expect(wizardAnd('Monk', { monkPathToPerfection: ['fortitude', 'will', 'fortitude'] }, 7).saves.reflex).not.toBe('master');
        expect(planRows(wizardAnd('Monk', {}, 15, false)).filter(r => r.startsWith('choice-monkPath'))).toEqual([]);
    });

    it('livello: la mente subconscia dello Psichico seconda classe è già nel piano, una volta sola', () => {
        const rows = planRows(wizardAnd('Psychic'));
        expect(rows.filter(r => r.startsWith('second-psychic-subconscious'))).toEqual(['second-psychic-subconscious@1']);
        expect(rows.filter(r => r.startsWith('choice-psychicSubconscious'))).toEqual([]);
    });

    // Cancelli del Cineticista: stesso percorso di scelte come prima e come seconda classe (il Mago prima classe ha la sua scuola)
    const gates = (c: Character) => getKineticistPlanChoices(c, { t: key => key, language: 'en', getName: entity => entity.name });
    const pick = (c: Character, slotId: string, value: string | ((options: string[]) => string)): Character => {
        const slot = gates(c).find(s => s.id === slotId);
        if (!slot) throw new Error(`riga mancante: ${slotId} (${gates(c).map(s => s.id).join(', ')})`);
        return slot.select(c, typeof value === 'string' ? value : value(slot.options.map(o => o.value)));
    };
    const shape = (c: Character) => gates(c).map(s => ({ id: s.id, level: s.level, value: s.value, options: s.options.map(o => o.value) }));
    const school = () => specId('Wizard', getSpecializationsForClass(getClassIdByName('Wizard')!)[0].options[0].name);
    const gateWalk = (start: Character): Character[] => {
        const fire = specId('Kineticist', 'Fire Gate');
        const impulse = (name: string) => getFeats().find(f => f.name === name)!.id;
        const steps = [start];
        const step = (slotId: string, value: string | ((options: string[]) => string)) => steps.push(pick(steps[steps.length - 1], slotId, value));
        step('kinetic-gate-mode', 'single');
        step('kinetic-gate-element-0', fire);
        step('kinetic-gate-impulse-0', impulse('Flying Flame'));
        step('kinetic-threshold-5', 'expand_the_portal');
        step('kinetic-threshold-5-junction', options => options.find(o => o.includes('skill_junction'))!);
        step('kinetic-threshold-5', 'fork_the_path');
        step('kinetic-threshold-5-element', specId('Kineticist', 'Air Gate'));
        return steps;
    };

    it('livello: i cancelli del Cineticista seconda classe, riga per riga come per la prima', () => {
        const own = school();
        const dual = gateWalk(wizardAnd('Kineticist', { classSpecializationId: own }, 5));
        const ref = gateWalk(first('Kineticist', undefined, {}, 5));
        expect(gates(dual[0]).find(s => s.id === 'kinetic-gate-mode')!.parentId).toBe('secondaryClass');
        expect(gates(dual[0]).find(s => s.id === 'kinetic-threshold-5')!.parentId).toBe('secondaryClass');
        dual.forEach((c, i) => {
            expect(shape(c), `passo ${i}`).toEqual(shape(ref[i]));
            expect(c.classId).toBe(getClassIdByName('Wizard'));
            expect(c.classSpecializationId).toBe(own);
            // stessa voce due volte = stesso talento allo stesso livello, sotto qualunque etichetta di concessione
            const keys = c.feats.map(f => `${getFeats().find(x => x.id === f.featId || x.rawId === f.featId)?.id ?? f.featId}|${f.level}`);
            expect(keys.length, `passo ${i}: doppioni`).toBe(new Set(keys).size);
        });
        // la scelta ha effetto: la giunzione di abilità presa al passo 5 addestra l'abilità anche con il Mago prima classe
        const junctionSkill = getKineticistJunctionSkillTraining(dual[5], 5)!.skill;
        expect(skillRank(dual[4], junctionSkill)).toBe('untrained');
        expect(skillRank(dual[5], junctionSkill)).toBe('trained');
        const last = dual[dual.length - 1];
        expect(last.secondaryClassSpecializationId).toBe(specId('Kineticist', 'Fire Gate'));
        expect(planRows(last)).toEqual(expect.arrayContaining(['kinetic-gate-mode@1', 'kinetic-threshold-5@5']));
        expect(gates(wizardAnd('Kineticist', {}, 5, false))).toEqual([]);
        // Doppio Cancello: i due elementi finiscono nel campo della seconda classe
        const two = [specId('Kineticist', 'Fire Gate'), specId('Kineticist', 'Air Gate')];
        const double = pick(pick(pick(dual[0], 'kinetic-gate-mode', 'dual'), 'kinetic-gate-element-0', two[0]), 'kinetic-gate-element-1', two[1]);
        expect(double.secondaryClassSpecializationId).toEqual(two);
        expect(double.classSpecializationId).toBe(own);
    });

    it('livello: la giunzione di abilità del Cineticista seconda classe vede le abilità della prima', () => {
        // Il Guerriero addestra Atletica (la sua scelta di classe): la giunzione che la dà deve chiedere l'abilità sostitutiva
        const rows = (first: string, extra: Extra) => ['air', 'earth', 'fire', 'metal', 'water', 'wood'].map(element => {
            const start = build({
                classId: getClassIdByName(first)!, secondaryClassId: getClassIdByName('Kineticist')!,
                secondaryClassSpecializationId: specId('Kineticist', `${element[0].toUpperCase()}${element.slice(1)} Gate`), ...extra,
            }, 5);
            const c = pick(pick(start, 'kinetic-threshold-5', 'expand_the_portal'), 'kinetic-threshold-5-junction', `${element}_gate_skill_junction`);
            return { skill: getKineticistJunctionSkillTraining(c, 5)?.skill, asks: gates(c).some(s => s.id === 'kinetic-threshold-5-skill') };
        }).filter(r => r.skill === 'Athletics');
        const trained = rows('Fighter', { classSkillChoice: 'athletics' });
        expect(trained.length).toBeGreaterThan(0);
        expect(trained.every(r => r.asks)).toBe(true);
        expect(rows('Wizard', {}).some(r => r.asks)).toBe(false);
    });

    it('talenti: lo slot della seconda classe offre solo gli impulsi dei suoi elementi', async () => {
        const listed = async (c: Character, classId: string) => {
            await render(<FeatBrowser onClose={() => undefined} onSelect={() => undefined} character={c} characterLevel={1} filterCategory="class" classId={classId} />);
            return container.textContent ?? '';
        };
        const kineticist = getClassIdByName('Kineticist')!;
        for (const c of [first('Kineticist', 'Fire Gate'), second('Kineticist', 'Fire Gate')]) {
            const text = await listed(c, kineticist);
            expect(text).toContain('Flying Flame');
            expect(text).not.toContain('Four Winds');
        }
    });

    it('talenti: Sovrapposizione Elementale offre gli impulsi compositi anche nello slot della seconda classe', () => {
        const offered = (c: Character) => getFeatPlanChoices(c, { t: key => key, language: 'en', getName: entity => entity.name }, 0)
            .find(s => s.parentId === 'feat-0')!.options.map(o => o.label);
        const ref = offered(first('Kineticist', 'Fire Gate', { feats: [feat('Elemental Overlap', 8, 'class')] }, 12));
        expect(ref.length).toBeGreaterThan(0);
        expect(offered(second('Kineticist', 'Fire Gate', { feats: [feat('Elemental Overlap', 8)] }, 12))).toEqual(ref);
    });

    it('pannello Impulsi: un impulso preso nello slot della seconda classe', async () => {
        const ref = await impulses(first('Kineticist', 'Fire Gate', { feats: [feat('Flying Flame', 1, 'class')] }));
        expect(ref.text).toContain('Flying Flame');
        expect((await impulses(second('Kineticist', 'Fire Gate', { feats: [feat('Flying Flame', 1)] }))).text).toContain('Flying Flame');
    });

    it('Rifocalizza: Hex Focus riempie la riserva con la Strega seconda classe', async () => {
        const c = second('Witch', undefined, { feats: [feat('Qi Spells', 2), feat('Hex Focus', 12)] }, 14);
        const max = c.spellcasting!.focusPool!.max;
        expect(max).toBeGreaterThan(1);
        const empty = { ...c, spellcasting: { ...c.spellcasting!, focusPool: { ...c.spellcasting!.focusPool!, current: 0 } } };
        let updated: Character | undefined;
        await render(<RestModal character={empty} onClose={() => undefined} onCharacterUpdate={u => { updated = u; }} />);
        const button = [...container.querySelectorAll('button')].find(b => b.textContent?.trim() === 'Refocus')!;
        await act(async () => { button.click(); });
        expect(updated?.spellcasting?.focusPool?.current).toBe(max);
    });

    it('riposo: le abilità del Tomo si scelgono anche con il Taumaturgo seconda classe', async () => {
        const rest = (c: Character) => render(<RestModal character={c} onClose={() => undefined} onCharacterUpdate={() => undefined} initialTab="long" />);
        await rest(second('Thaumaturge', 'Tome'));
        expect(container.querySelector('.rest-tome-skills')).toBeTruthy();
        await rest(second('Thaumaturge', 'Tome', {}, 5, false));
        expect(container.querySelector('.rest-tome-skills')).toBeNull();
    });

    it('Rifocalizza: Fuoco della Rivelazione riempie la riserva con l\'Oracolo seconda classe', async () => {
        // Qi Spells dà il secondo Punto Focalizzazione: Rifocalizza senza il talento dell'Oracolo ne restituirebbe uno solo
        const c = second('Oracle', 'Flames', { feats: [feat('Qi Spells', 2), feat("Revelation's Focus", 14)] }, 14);
        const max = c.spellcasting!.focusPool!.max;
        expect(max).toBeGreaterThan(1);
        const empty = { ...c, spellcasting: { ...c.spellcasting!, focusPool: { ...c.spellcasting!.focusPool!, current: 0 } } };
        let updated: Character | undefined;
        await render(<RestModal character={empty} onClose={() => undefined} onCharacterUpdate={u => { updated = u; }} />);
        const button = [...container.querySelectorAll('button')].find(b => b.textContent?.trim() === 'Refocus')!;
        await act(async () => { button.click(); });
        expect(updated?.classId).toBe(getClassIdByName('Fighter'));
        expect(updated?.spellcasting?.focusPool?.current).toBe(max);
    });
});

// @vitest-environment happy-dom
/**
 * Lotto 2E (N25; audit K9-05, bug B032): i numeri con cui la finestra dei dadi tira un incantesimo «Concesso da oggetti» sono scritti nella sottoscheda.
 * GM Core, «Casting Spells from a Wand»: «use your spell attack modifier and spell DC». Gli oggetti che stampano numeri propri usano quelli:
 * Gate Attenuator «a spell attack modifier of +7 and spell DC of 17. If you're a kineticist and the spell's element matches one of your kinetic
 * elements, you can use your impulse attack modifier instead of the spell attack modifier or your impulse DC instead of the spell DC»;
 * Troubadour's Cap «You cast Hypnotize (DC 37)», «casting Prismatic Spray (DC 35)».
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../../hooks/useDiceRoller';
import { LanguageProvider } from '../../../hooks/useLanguage';
import { classes } from '../../../data';
import { getSpells } from '../../../data/pf2e-loader';
import { getKineticistElementFromGateId, getSpecializationsForClass } from '../../../data/classSpecializations';
import { it as dictionary } from '../../../i18n/it';
import { loadContentTranslations } from '../../../data/i18n';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../../types';
import { recalculateCharacter } from '../../../utils/characterRecalculator';
import { getSpellcastingStats } from '../../../utils/spellStats';
import { getItemRowStats } from '../../../utils/spellPanelStats';
import { getSpellPrintData } from '../../../utils/printSpells';
import { buildSpellPageLines } from '../../../utils/printSpellPage';
import { getImpulseAttackBreakdown } from '../../../utils/impulseRollModifiers';
import { getImpulseProficiencyRankForLevel } from '../../../utils/impulsePanelState';
import { calculateClassDCWithConditions } from '../../../utils/classProficiency';
import { SpellsPanel } from '../SpellsPanel';
import { GlobalDiceDisplay } from '../../common/GlobalDiceDisplay';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ATTACK = dictionary['stats.spellAttack'];
const DC = dictionary['stats.spellDC'];
const GATE = 'ioiMUDqv85BI4shY';
const CAP = 'h7OCAvvnUnCIM9Aj';
const item = (id: string, name: string, extra: object = {}): EquippedItem =>
    ({ id, instanceId: id, name, bulk: 0, quantity: 1, invested: true, worn: true, ...extra }) as unknown as EquippedItem;
const gate = (element: string) => item(GATE, 'Gate Attenuator', { spellGrant: { selectedChoice: element } });
const wand = () => item('wand-qa', 'Magic Wand (1st-Rank Spell)', { invested: false, wielded: { hands: 1 }, wand: { spellId: getSpells().find(s => s.name === 'Breathe Fire')!.id } });
const classId = (name: string) => classes.find(c => c.name === name)!.id;
const wizard = (equipment: EquippedItem[]) => recalculateCharacter({ ...createEmptyCharacter(), classId: classId('Wizard'), level: 10, equipment } as Character);

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root | undefined;
const Probe = () => { api = useDiceRoller(); return null; };

async function openItemsTab(character: Character): Promise<HTMLElement> {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root!.render(<LanguageProvider><DiceRollerProvider><Probe />{createElement(SpellsPanel, { character, onCharacterUpdate: () => { /* fermo */ } })}<GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
    const tabs = Array.from(container.querySelectorAll<HTMLButtonElement>('.subtab-btn'));
    const innate = tabs.find(b => /innat/i.test(b.textContent ?? ''));
    if (innate) await act(async () => { innate.click(); });
    return container.querySelector<HTMLElement>('.item-granted-spells')!;
}
const spans = (el: Element) => Array.from(el.querySelectorAll('span')).map(s => (s.textContent ?? '').replace(/\s+/g, ' ').trim());
const rowOf = (section: HTMLElement, hint: RegExp) => Array.from(section.querySelectorAll<HTMLElement>('.spell-row')).find(r => hint.test(r.querySelector('.custom-item-hint')?.textContent ?? ''))!;
const cast = async (row: HTMLElement) => { await act(async () => { row.querySelector<HTMLButtonElement>('.spell-cast-btn')!.click(); }); return api.pendingSpellData!; };

beforeAll(async () => { await loadContentTranslations(); });
afterEach(async () => {
    if (root) await act(async () => { root!.unmount(); });
    root = undefined;
    container?.remove();
    localStorage.clear();
});

describe('incantesimi concessi da oggetti: numeri scritti = numeri tirati', () => {
    it('bacchetta: la sezione scrive attacco e CD dell\'incantatore, gli stessi della finestra', async () => {
        const character = wizard([wand()]);
        const stats = getSpellcastingStats(character);
        const section = await openItemsTab(character);
        const strip = section.querySelector('.item-stats-strip')!;
        expect(spans(strip)).toContain(`${ATTACK} +${stats.spellAttack}`);
        expect(spans(strip)).toContain(`${DC} ${stats.spellDC}`);
        const data = await cast(section.querySelector<HTMLElement>('.spell-row')!);
        expect([data.spellAttack, data.spellDC]).toEqual([stats.spellAttack, stats.spellDC]);
    });

    it('Gate Attenuator: la riga scrive +7 / CD 17 e la finestra usa quelli; senza altre righe niente striscia dell\'incantatore', async () => {
        const section = await openItemsTab(wizard([gate('metal')]));
        const row = rowOf(section, /Attenuatore/);
        expect(spans(row)).toContain(`${ATTACK} +7`);
        expect(spans(row)).toContain(`${DC} 17`);
        expect(section.querySelector('.item-stats-strip')).toBeNull();
        const data = await cast(row);
        expect([data.spellAttack, data.spellDC, data.existingAttackBonuses]).toEqual([7, 17, []]);
    });

    // nessuno dei due ha danni o tiri per colpire: non aprono la finestra, la CD si legge solo sulla riga
    it('Cappello del Trovatore: la riga scrive CD 37 (Ipnotizzare) e CD 35 (Spruzzo Prismatico)', async () => {
        const section = await openItemsTab(wizard([item(CAP, "Troubadour's Cap")]));
        const rows = Array.from(section.querySelectorAll<HTMLElement>('.spell-row'));
        expect(rows.map(r => spans(r).find(t => new RegExp(`^${DC} \\d+$`).test(t))).sort()).toEqual([`${DC} 35`, `${DC} 37`]);
    });

    it('Cineta con l\'elemento dell\'oggetto: il migliore tra il numero stampato e quello d\'impulso; con un altro elemento restano +7 / 17', () => {
        const kineticist = (element: string) => {
            const id = classId('Kineticist');
            const fireGate = getSpecializationsForClass(id)[0].options!.find(g => getKineticistElementFromGateId(g.id) === 'fire')!;
            return recalculateCharacter({ ...createEmptyCharacter(), classId: id, level: 10, classSpecializationId: fireGate.id, abilityScores: { str: 10, dex: 14, con: 20, int: 10, wis: 12, cha: 10 }, equipment: [gate(element)] } as Character);
        };
        const matching = kineticist('fire');
        const impulseAttack = getImpulseAttackBreakdown(matching, getImpulseProficiencyRankForLevel(10)).total;
        const impulseDc = calculateClassDCWithConditions(matching, ['con'])!.value;
        expect(impulseAttack).toBeGreaterThan(7);
        expect(getItemRowStats(matching, GATE, 'x')).toMatchObject({ attack: impulseAttack, dc: impulseDc });
        expect(getItemRowStats(kineticist('water'), GATE, 'x')).toMatchObject({ attack: 7, dc: 17 });
    });

    it('la stampa scrive gli stessi numeri: la riga di attacco / CD sotto «Concessi da oggetti», e quelli stampati dall\'oggetto accanto al suo nome', () => {
        const character = wizard([wand(), gate('metal')]);
        const stats = getSpellcastingStats(character);
        const lines = buildSpellPageLines(getSpellPrintData(character), 'it');
        const heading = lines.findIndex(l => l.kind === 'heading' && l.id === 'items');
        expect(lines[heading + 1]).toMatchObject({ kind: 'stats', attack: stats.spellAttack, dc: stats.spellDC });
        expect(lines.slice(heading).filter(l => l.kind === 'item-stats')).toEqual([expect.objectContaining({ item: expect.stringMatching(/^Attenuatore/), attack: 7, dc: 17 })]);
        // solo l'oggetto con numeri propri: niente riga dell'incantatore
        const only = buildSpellPageLines(getSpellPrintData(wizard([gate('metal')])), 'it');
        expect(only[only.findIndex(l => l.kind === 'heading' && l.id === 'items') + 1].kind).toBe('item-stats');
    });

    it('stampa di un non incantatore senza innati: la sezione degli oggetti scrive attacco e CD (l\'intestazione non è stampata)', () => {
        const base = recalculateCharacter({ ...createEmptyCharacter(), classId: classId('Fighter'), level: 10, equipment: [wand()] } as Character);
        const character = { ...base, spellcasting: base.spellcasting ?? { tradition: 'arcane', spellcastingType: 'spontaneous', proficiency: 'untrained', keyAbility: 'cha', spellSlots: {}, knownSpells: [], innateSpells: [], focusSpells: [] } } as unknown as Character;
        const lines = buildSpellPageLines(getSpellPrintData(character), 'it');
        const heading = lines.findIndex(l => l.kind === 'heading' && l.id === 'items');
        expect(lines[heading + 1]).toMatchObject({ kind: 'stats', dc: getSpellcastingStats(character).spellDC });
    });

    it('un oggetto senza numeri propri non ne ha', () => {
        expect(getItemRowStats(wizard([wand()]), 'wand-qa', 'x')).toBeUndefined();
    });
});

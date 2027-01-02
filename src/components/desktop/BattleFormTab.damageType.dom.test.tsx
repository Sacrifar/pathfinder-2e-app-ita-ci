// @vitest-environment happy-dom
/**
 * BattleFormTab: il tiro del danno di un Colpo della forma nomina il tipo di danno nell'etichetta, come quello dei Colpi con le armi (finestra dei dadi,
 * registro del GM). Con l'interruttore di One with the Spirits («choose to have that Strike deal spirit damage», Divine Mysteries p. 295) il tipo è
 * spirituale; i dadi extra di un altro tipo dentro la formula sono nominati a parte. Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { createEmptyCharacter } from '../../types/character';
import type { Character } from '../../types/character';
import { getBattleForms } from '../../data/battleForms';
import { getEffectByName } from '../../data/effectLibrary';
import { getClassIdByName } from '../../data/classMetadata';
import { activateBattleForm } from '../../utils/battleFormState';
import { createActiveEffect, defaultEffectChoices } from '../../utils/effectInstances';
import { setSituationToggle } from '../../utils/situationalToggles';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { computeBattleFormView } from '../../utils/battleFormView';
import { renderRollLabel, type RollLabelPart } from '../../utils/rollLabel';
import { BattleFormTab } from './BattleFormTab';

const rollDice = vi.fn();
let language: 'en' | 'it' = 'en';
const t = (k: string) => (language === 'it' ? (itDict as Record<string, string>) : (en as Record<string, string>))[k] ?? k;
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t, language }) }));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const inForm = (formName: string, rank: number, effects: string[] = [], spirit = false, level = 16): Character => {
    const def = getBattleForms().find(f => f.name === formName)!;
    let c = recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Druid')!, level,
        activeEffects: effects.map(name => {
            const effect = getEffectByName(name)!;
            return createActiveEffect(effect, `inst-${effect.id}`, { choices: defaultEffectChoices(effect) });
        }),
    } as unknown as Character);
    if (spirit) c = recalculateCharacter(setSituationToggle(c, 'one-with-the-spirits-damage', true));
    return activateBattleForm(c, { formId: def.id, rank });
};

async function open(character: Character): Promise<void> {
    await act(async () => { root.render(<BattleFormTab character={character} onCharacterUpdate={() => undefined} />); });
}
/** Il pulsante del danno del Colpo (il quarto: dopo i tre attacchi) */
async function rollDamageOf(slug: string): Promise<{ formula: string; label: string; parts: string }> {
    rollDice.mockClear();
    const button = container.querySelectorAll<HTMLButtonElement>(`[data-strike="${slug}"] .battle-form-strike-buttons button`)[3];
    await act(async () => { button.click(); });
    const [formula, label, options] = rollDice.mock.calls[0] as [string, string, { labelParts?: RollLabelPart[] } | undefined];
    // Il registro di sessione rende le parti nella lingua di chi legge: anche quella deve nominare il tipo
    return { formula, label, parts: options?.labelParts ? renderRollLabel(options.labelParts, t, language) : '' };
}
const strikesOf = (c: Character) => computeBattleFormView(c, c.battleForm!)!.strikes;

beforeEach(() => {
    rollDice.mockReset();
    language = 'en';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
});

it.each(['through-water', 'target-submerged', 'submerged'])('B1847 · il pugno della scimmia offre un solo −2 (%s)', async position => {
    const c = inForm('Animal Form (Ape)', 3, [], false, 5);
    c.activeEffects = [createActiveEffect(getEffectByName('Aquatic Combat')!, 'acqua', { choices: { aquaticPosition: position } })];
    await open(c);
    const fist = strikesOf(c)[0];
    const row = container.querySelector<HTMLElement>(`[data-strike="${fist.slug}"]`)!;
    const attack = () => row.querySelector<HTMLButtonElement>('.battle-form-strike-buttons button')!;
    expect(attack().textContent).toContain('+14');
    const ticks = row.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    expect(ticks).toHaveLength(1);
    expect(ticks[0].closest('label')!.textContent).toMatch(/water/i);
    await act(async () => { ticks[0].click(); });
    expect(attack().textContent).toContain('+12');
    await act(async () => { attack().click(); });
    expect(rollDice.mock.calls[0][0]).toBe('1d20+12');
    expect(ticks[0].checked).toBe(false);
    expect(attack().textContent).toContain('+14');
});

it('B1847 · il −2 di circostanza assorbe il −1 già presente e la spunta è tradotta', async () => {
    language = 'it';
    const c = inForm('Animal Form (Ape)', 3, ['Aquatic Combat'], false, 5);
    c.buffs = [...c.buffs, { id: 'penalty', name: 'Penalty', selector: 'attack', type: 'circumstance', bonus: -1 } as Character['buffs'][number]];
    await open(c);
    const row = container.querySelector<HTMLElement>('[data-strike]')!;
    const tick = row.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    expect(tick.closest('label')!.textContent).toContain("l'attacco attraversa l'acqua");
    await act(async () => { tick.click(); });
    expect(row.querySelector('.battle-form-strike-buttons button')!.textContent).toContain('+12');
});

describe('linguetta Forma: tipo di danno nell\'etichetta del tiro', () => {
    it.each([['en', 'slashing', 'spirit'], ['it', 'tagliente', 'spirituale']] as const)('%s: il tipo della forma, e spirituale con l\'interruttore di One with the Spirits', async (lang, own, spirit) => {
        language = lang;
        const plain = inForm('Animal Form (Bear)', 6);
        const claw = strikesOf(plain).find(s => s.damage.damageType === 'slashing')!;
        await open(plain);
        const off = await rollDamageOf(claw.slug);
        expect(off.label).toContain(`(${own})`);
        expect(off.parts).toBe(off.label);
        expect(off.label.startsWith(`${t('weapons.damageRoll')}: `)).toBe(true);

        await open(inForm('Animal Form (Bear)', 6, ['One with the Spirits'], true));
        const on = await rollDamageOf(claw.slug);
        expect(on.label).toContain(`(${spirit})`);
        expect(on.label).not.toContain(own);
        expect(on.parts).toBe(on.label);
        expect(on.formula).toBe(off.formula);
    });

    // Il tasto del danno persistente (tentacolo di Elemental Embodied) e quello del critico (corno del Triceratopo): il tipo è una parte bilingue come per il
    // tiro normale, così chi legge il registro nell'altra lingua lo vede nella sua, ed è nominato una volta sola
    it.each([
        ['en', 'Element Embodied (Fire)', 10, 'tendril', 'persistent fire'],
        ['it', 'Element Embodied (Fire)', 10, 'tendril', 'fuoco persistente'],
        ['en', 'Dinosaur Form (Triceratops)', 5, 'horn', 'persistent bleed'],
        ['it', 'Dinosaur Form (Triceratops)', 5, 'horn', 'sanguinamento persistente'],
    ] as const)('%s: %s, il tasto del danno extra nomina il tipo', async (lang, form, rank, slug, type) => {
        language = lang;
        const c = inForm(form, rank, [], false, 20);
        const extra = strikesOf(c).find(s => s.slug === slug)!.extras.find(e => e.kind === 'persistent' || e.kind === 'critical')!;
        await open(c);
        rollDice.mockClear();
        const button = container.querySelector<HTMLButtonElement>(`[data-strike="${slug}"] [data-extra="${extra.kind}"] button`)!;
        await act(async () => { button.click(); });
        const [formula, label, options] = rollDice.mock.calls[0] as [string, string, { labelParts?: RollLabelPart[] }];
        expect(formula).toBe(extra.formula);
        expect(label.startsWith(`${t('weapons.damageRoll')}: `)).toBe(true);
        expect(label.endsWith(` (${type})`)).toBe(true);
        expect(label.split(type.split(' ')[0]).length).toBe(2);
        expect(renderRollLabel(options.labelParts!, t, language)).toBe(label);
        // Il registro di sessione letto nell'altra lingua
        const other = lang === 'en' ? 'it' : 'en';
        const otherDict = (other === 'it' ? itDict : en) as Record<string, string>;
        expect(renderRollLabel(options.labelParts!, k => otherDict[k] ?? k, other)).toContain(other === 'it' ? 'persistente' : 'persistent');
    });

    // La fixture QA O3S1-druido-forma-L12 prende Insect Form: l'etichetta intera è quella della ricetta
    it.each([['en', 'Damage Roll: Stinger (persistent poison)'], ['it', 'Tiro del danno: Pungiglione (veleno persistente)']] as const)('%s: il pungiglione dello Scorpione', async (lang, expected) => {
        language = lang;
        await open(inForm('Insect Form (Scorpion)', 5, [], false, 12));
        rollDice.mockClear();
        const button = container.querySelector<HTMLButtonElement>('[data-strike="stinger"] [data-extra="persistent"] button')!;
        await act(async () => { button.click(); });
        expect(rollDice.mock.calls[0].slice(0, 2)).toEqual(['2d4', expected]);
    });

    it.each([['en', 'spirit'], ['it', 'spirituale']] as const)('%s: i dadi extra di un altro tipo dentro la formula sono nominati a parte', async (lang, extraType) => {
        language = lang;
        const c = inForm('Devil Form (Barbazu)', 6);
        const strike = strikesOf(c).find(s => s.extras.some(e => e.kind === 'always' && e.damageType === 'spirit'))!;
        const extra = strike.extras.find(e => e.kind === 'always' && e.damageType === 'spirit')!;
        await open(c);
        const rolled = await rollDamageOf(strike.slug);
        expect(rolled.formula).toContain(extra.formula);
        expect(rolled.label).toContain(`(+${extra.formula} ${extraType})`);
        expect(rolled.parts).toBe(rolled.label);
    });
});

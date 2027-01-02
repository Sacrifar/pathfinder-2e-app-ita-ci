// @vitest-environment happy-dom
/**
 * Lotto 2E (N24; audit K9-01 e K9-09): i dadi di un altro tipo che il Colpo tira (rune elementali accese, privilegi di classe come il Potenziamento
 * Offensivo dell'Inventore) sono nominati col tipo nel titolo dei pulsanti del danno e nell'etichetta del tiro, come li dice la carta.
 * La finestra riceve la vista vera del costruttore (`buildWeaponStrikeViews`), come da WeaponsPanel.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { classes } from '../../data';
import { getSpells, getWeapons } from '../../data/pf2e-loader';
import { loadContentTranslations } from '../../data/i18n';
import { setSelectedSpellstrike, spellstrikeOptionKey } from '../../utils/magusSpellstrikeStrike';
import { applyThrowResult } from '../../utils/rollFrom3DResults';
import { getClassFeatureByName } from '../../data/classFeatures';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../types';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { buildWeaponStrikeViews } from '../../utils/weaponStrikeView';
import { activeElementalDice, conditionalDamageKey } from '../../utils/conditionalDamage';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
import { GlobalDiceDisplay } from './GlobalDiceDisplay';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

const sword = () => getWeapons().find(w => w.name === 'Longsword')!;
const item = (runes?: object): EquippedItem =>
    ({ id: sword().id, instanceId: 'a', name: 'Longsword', bulk: 1, invested: false, worn: false, wielded: { hands: 1 }, ...(runes ? { runes } : {}) }) as unknown as EquippedItem;

/** La vista del Colpo con le rune `active` accese, aperta nella finestra */
async function openStrike(character: Character, equipped: EquippedItem): Promise<void> {
    const { view } = buildWeaponStrikeViews(character, sword(), equipped, false, r => activeElementalDice(r, character.activeConditionalDamage, 'a'));
    await act(async () => {
        api.openDiceBoxWithWeapon({ weaponId: sword().id, scopeKey: 'a', weaponName: 'Spada Lunga', damageType: 'slashing', isTwoHanded: false, isAgile: false, ...view });
    });
}

const button = (selector: string) => container.querySelector(selector) as HTMLButtonElement;
const damageButton = () => button('button.damage-btn:not(.crit-btn):not(.triple-btn):not(.persistent-strike-btn)');
const critButton = () => button('button.crit-btn:not(.triple-btn)');
const tripleButton = () => button('button.triple-btn');
const last = () => api.rolls[api.rolls.length - 1];

beforeEach(async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    clearArmedModifiers();
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('dadi di un altro tipo nel titolo e nel registro del tiro', () => {
    it.each(['Acid Arrow', 'Shocking Grasp'])('Colpo Magico con %s spiega il persistente senza offrire moltiplicatori', async name => {
        await loadContentTranslations();
        const base = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Magus')!.id, level: 5, equipment: [item()],
        } as Character);
        const spell = getSpells().find(s => s.name === name)!;
        await openStrike(setSelectedSpellstrike({ ...base, spellcasting: { ...base.spellcasting!, knownSpells: [spell.id],
            preparedSlots: { 2: [{ spellId: spell.id }] } } }, spellstrikeOptionKey(spell.id, 2)), item());
        const buttons = container.querySelectorAll('[data-testid="strike-persistent-button"]');
        expect.soft(buttons).toHaveLength(1);
        expect(buttons[0].textContent).toContain('Il danno persistente non raddoppia');
        expect(buttons[0].textContent).not.toMatch(/solo se:/i);
        if (name === 'Shocking Grasp') expect(buttons[0].textContent).toContain('metallo');
    });

    it('Colpo Magico con Disidratare spende la spunta ma lascia il persistente separato anche dopo Triplo', async () => {
        await loadContentTranslations();
        const base = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Magus')!.id, level: 5, equipment: [item()],
        } as Character);
        const spell = getSpells().find(s => s.name === 'Dehydrate')!;
        await openStrike(setSelectedSpellstrike({ ...base, spellcasting: { ...base.spellcasting!, knownSpells: [spell.id],
            preparedSlots: { 3: [{ spellId: spell.id }] } } }, spellstrikeOptionKey(spell.id, 3)), item());
        const tick = () => Array.from(container.querySelectorAll('label')).find(l => l.textContent?.includes('Colpo Magico'));
        await act(async () => { tick()!.querySelector('input')!.click(); });
        await act(async () => { tripleButton().click(); });
        expect(last().total).toBe((1 + last().modifier) * 3);
        expect(tick()).toBeUndefined();
        const selector = '[data-testid="strike-persistent-button"]';
        expect(container.querySelectorAll(selector)).toHaveLength(1);
        expect(button(selector).title).toContain('4d6 fuoco');
        await act(async () => { button(selector).click(); });
        expect(last().total).toBe(4);
        expect(last().label).toContain('Colpo Magico');
    });

    for (const [name, factor] of [['Thunderstrike', 1], ['Thunderstrike', 2], ['Ray of Frost', 3]] as const) {
        it(`Colpo Magico ${name} ×${factor}: parziali, lingua, spesa e nuovo tiro nella stessa finestra`, async () => {
            await loadContentTranslations();
            const base = recalculateCharacter({
                ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Magus')!.id, level: 5, equipment: [item()],
            } as Character);
            const spell = getSpells().find(s => s.name === name)!;
            const save = name === 'Thunderstrike';
            const c = setSelectedSpellstrike({ ...base, spellcasting: { ...base.spellcasting!, knownSpells: [spell.id],
                preparedSlots: { 1: [{ spellId: spell.id }] } } }, spellstrikeOptionKey(spell.id, save ? 1 : 3));
            await openStrike(c, item());
            const tick = () => Array.from(container.querySelectorAll('label')).find(l => l.textContent?.includes('Colpo Magico'));
            expect(tick()).toBeDefined();
            if (save) expect.soft(tick()?.textContent).toContain('elettricità + sonoro');
            await act(async () => { tick()!.querySelector('input')!.click(); });
            if (save) {
                for (const b of [damageButton(), critButton()]) expect(b.title).toContain('+ 1d12 elettricità + 1d4 sonoro');
            }
            await act(async () => { (factor === 1 ? damageButton() : factor === 2 ? critButton() : tripleButton()).click(); });
            const roll = last();
            expect.soft(roll.label).toContain('Colpo Magico');
            expect.soft(roll.total).toBe((1 + roll.modifier) * factor);
            expect.soft(roll.typedExtras).toEqual(save ? [{ damageType: 'electricity', value: 1 }, { damageType: 'sonic', value: 1 }]
                : [{ damageType: 'cold', value: 12 }]);
            if (save) {
                const landed = applyThrowResult([{ ...roll, landed: false }], roll.id, [8, 12, 4].map((sides, i) => ({ sides, rolls: [{ value: [4, 9, 3][i] }] }))).applied;
                expect.soft(landed?.total).toBe((4 + roll.modifier) * factor);
                expect.soft(landed?.typedExtras?.map(e => e.value)).toEqual([9, 3]);
            }
            expect.soft(!!tick()).toBe(false);
            await act(async () => { damageButton().click(); });
            expect(last().typedExtras).toBeUndefined();
            expect(last().formula).not.toContain('d4');
        });
    }
    it('runa Infuocata e Astrale accese: «+1d6 fuoco» e «+1d6 spirituale» in titoli, formula ed etichetta; il critico li segna ×2 e il triplo ×3', async () => {
        const runes = { potencyRune: 1, propertyRunes: ['flaming', 'astral'] };
        const character = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 10,
            equipment: [item(runes)], activeConditionalDamage: [conditionalDamageKey('a', 'flaming'), conditionalDamageKey('a', 'astral')],
        } as Character);
        await openStrike(character, item(runes));
        for (const [b, suffix] of [[damageButton(), ''], [critButton(), ' ×2'], [tripleButton(), ' ×3']] as const) {
            expect(b.title).toContain(`+1d6 fuoco${suffix}`);
            expect(b.title).toContain(`+1d6 spirituale${suffix}`);
            expect(b.title.match(/1d6/g), b.title).toHaveLength(2);
        }
        await act(async () => { damageButton().click(); });
        expect(last().formula.match(/1d6/g)).toHaveLength(2);
        expect(last().label).toContain('+1d6 fuoco +1d6 spirituale');
        // Infuocata: il persistente sul critico (QA n264) è un tasto a parte della stessa finestra, e tira 1d10 di fuoco
        const persistent = button('button.persistent-strike-btn');
        expect(persistent.textContent).toContain('1d10');
        await act(async () => { persistent.click(); });
        expect(last().formula).toBe('1d10 persistent fire');
    });

    it('runa Ferente (nessuna spunta): il danno non ha il d6 della runa, i tre tasti del persistente sì', async () => {
        const runes = { potencyRune: 1, propertyRunes: ['wounding'] };
        const character = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 10, equipment: [item(runes)] } as Character);
        await openStrike(character, item(runes));
        expect(damageButton().title).not.toContain('1d6');
        await act(async () => { damageButton().click(); });
        expect(last().formula).not.toContain('1d6');
        const persistent = Array.from(container.querySelectorAll<HTMLButtonElement>('button.persistent-strike-btn'));
        expect(persistent).toHaveLength(3);
        await act(async () => { persistent[0].click(); });
        expect(last().formula).toBe('1d6 persistent bleed');
    });

    it('runa spenta: nessuna nota', async () => {
        const runes = { potencyRune: 1, propertyRunes: ['flaming'] };
        const character = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 10, equipment: [item(runes)] } as Character);
        await openStrike(character, item(runes));
        expect(damageButton().title).not.toContain('fuoco');
    });

    it('Inventore, Potenziamento Offensivo: «+1d6 fuoco» nel titolo e nell\'etichetta', async () => {
        const character = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level: 10,
            classSpecializationId: getClassFeatureByName('Armor Innovation')!.id,
            inventorWeaponChoices: { offensiveBoost: 'fire', armorBoostWeapon: 'a' },
            equipment: [item()],
        } as Character);
        await openStrike(character, item());
        expect(damageButton().title).toContain('(+1d6 fuoco)');
        expect(damageButton().title.match(/1d6/g), damageButton().title).toHaveLength(1);
        await act(async () => { damageButton().click(); });
        expect(last().formula).toContain('1d6');
        expect(last().label).toContain('+1d6 fuoco');
        expect(last().weaponData?.diceGroupTypes).toEqual([undefined, 'fire']);
    });
});

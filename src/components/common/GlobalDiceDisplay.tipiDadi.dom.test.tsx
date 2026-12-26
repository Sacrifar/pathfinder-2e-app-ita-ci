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
import { getWeapons } from '../../data/pf2e-loader';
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

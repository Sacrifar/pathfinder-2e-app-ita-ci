// @vitest-environment happy-dom
/**
 * Lotto 2F (K9-02, K9-03): Soglia di Rottura e bonus dello scudo alzato hanno una sola fonte per pannello Difesa, calcolo della CA,
 * stampa e «Opzioni armatura».
 * GM Core, «Shield Rune»: «Reinforcing runes make a shield significantly more durable»: ogni runa aumenta anche la SR, con un massimo
 * (minore: +22, massimo 32). L'aumento e' la meta' dei PF aggiunti, come nella description dei dati.
 */
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem } from '../../types';
import type { CustomMaterial } from '../../types/customMaterials';
import { classes } from '../../data';
import { getArmor, getShields, getWeapons } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { emptyCustomGear, resetCustomGearCache, sanitizeCustomArmor, sanitizeCustomShield, sanitizeCustomWeapon, setCustomGear, upsertCustomGear } from '../../utils/customGear';
import { getEquippedStrikeItems } from '../../utils/strikeData';
import { equipArmorFromInventory, equipShieldFromInventory } from '../../utils/defenseEquip';
import { emptyCustomPack, exportCustomPackJson, importCustomPackJson, resetCustomPackCache, setCustomPack } from '../../utils/customPack';
import { getShieldDisplayStats } from '../../utils/shieldStats';
import { getEquippedShieldEntry } from '../../utils/equippedDefense';
import { getAC } from '../../utils/sheetStats';
import { calculateConditionPenalties } from '../../utils/conditionModifiers';
import { getArmorClassBreakdown } from '../../utils/armorClassBreakdown';
import { buildPrintPage1 } from '../../utils/printSheet';
import { TAKE_COVER_TOGGLE } from '../../utils/itemToggleStats';
import { DefensePanel } from './DefensePanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ALLOY: CustomMaterial = {
    id: 'custom:2f-lega', name: '2F Alloy', nameIt: 'Lega 2F', description: 'Test.', descriptionIt: 'Test.', traits: [], level: 8, rarity: 'rare',
    grades: {
        low: { minLevel: 8, priceGp: 100, pricePerBulkGp: 10, hardness: 5, hp: 30, bt: 18 },
        // 5 di SR: con la runa minore 5 + 22 resta sotto il massimo di 32
        standard: { minLevel: 10, priceGp: 200, pricePerBulkGp: 20, hardness: 5, hp: 20, bt: 5 },
        // piu' robusto del massimo della runa minore: la runa non toglie niente
        high: { minLevel: 16, priceGp: 900, pricePerBulkGp: 90, hardness: 12, hp: 90, bt: 40 },
    },
};

beforeAll(() => {
    resetCustomPackCache();
    setCustomPack({ ...emptyCustomPack(), materials: [ALLOY] });
});
afterAll(() => {
    localStorage.clear();
    resetCustomPackCache();
});
beforeEach(() => { localStorage.setItem('pf2e-language', 'en'); });
afterEach(() => { document.body.innerHTML = ''; });

const shield = (name: string) => getShields().find(s => s.name === name)!;

function bearer(name: string, patch: Partial<EquippedItem> = {}, extra: Partial<Character> = {}): Character {
    const item = shield(name);
    const base = {
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 12,
        equipment: [{ id: item.id, instanceId: 's', name: item.name, bulk: item.bulk, invested: false, worn: false, ...patch } as EquippedItem],
        ...extra,
    } as Character;
    return recalculateCharacter(equipShieldFromInventory(recalculateCharacter(base), item, 's'));
}
const material = (materialGrade: string, runes?: number): Partial<EquippedItem> => ({
    customization: { material: ALLOY.id, materialGrade } as EquippedItem['customization'],
    ...(runes ? { runes: { reinforcingRune: runes } as EquippedItem['runes'] } : {}),
});
const stats = (c: Character) => getShieldDisplayStats(c, shield('Steel Shield'), getEquippedShieldEntry(c));
const acOf = (c: Character) => getAC(c, calculateConditionPenalties([]));
const holding = (c: Character, currentHp: number, raised: boolean): Character => ({ ...c, shieldState: { currentHp, raised } });
const raisedGain = (c: Character, currentHp: number) => acOf(holding(c, currentHp, true)) - acOf(holding(c, currentHp, false));

function render(c: Character, onUpdate: (next: Character) => void = () => undefined) {
    const el = document.body.appendChild(document.createElement('div'));
    const root = createRoot(el);
    act(() => {
        root.render(createElement(LanguageProvider, null, createElement(DiceRollerProvider, null,
            createElement(DefensePanel, { character: c, ac: acOf(c), onCharacterUpdate: onUpdate }))));
    });
    return { el, done: () => { act(() => root.unmount()); el.remove(); } };
}

describe('Soglia di Rottura: una sola fonte (K9-03)', () => {
    it.each([
        ['materiale con SR propria, senza runa', material('low'), 30, 18],
        ['SR propria + runa minore: tetto di 32', material('low', 1), 64, 32],
        ['SR propria bassa + runa minore: sotto il tetto (5 + 22)', material('standard', 1), 64, 27],
        ['materiale gia\' oltre il massimo della runa: SR invariata', material('high', 1), 90, 40],
    ])('%s', (_label, patch, maxHp, bt) => {
        const c = bearer('Steel Shield', patch);
        expect(stats(c)).toMatchObject({ maxHp, brokenThreshold: bt });
        expect(buildPrintPage1(c, 'it').ac.shield).toMatchObject({ maxHp, breakThreshold: bt });
        expect(raisedGain(c, bt + 1)).toBe(2);
        expect(raisedGain(c, bt)).toBe(0);
    });

    it('runa superiore: +40 di SR, la meta\' degli 80 PF (description dei dati; il .txt del GM Core scrive 42, ma il suo massimo di 60 e\' la meta\' di 120)', () => {
        expect(stats(bearer('Steel Shield', material('standard', 4)))).toMatchObject({ maxHp: 100, brokenThreshold: 45 });
    });

    it('Scudo Benedetto su un materiale con SR propria: vale la runa concessa (al 12o livello, moderata)', () => {
        const base = bearer('Steel Shield', material('standard'), { classId: classes.find(c => c.name === 'Champion')!.id, championData: { blessingSelections: ['blessed-shield'] } } as unknown as Partial<Character>);
        const result = stats(base);
        expect(result.reinforcingRune).toBe(3);
        expect(result).toMatchObject({ maxHp: 84, brokenThreshold: 37 });
    });

    it('scudi senza materiale proprio: meta\' dei PF, anche con la runa e con l\'override', () => {
        expect(stats(bearer('Steel Shield'))).toMatchObject({ maxHp: 20, brokenThreshold: 10 });
        expect(stats(bearer('Steel Shield', { runes: { reinforcingRune: 4 } as EquippedItem['runes'] }))).toMatchObject({ maxHp: 100, brokenThreshold: 50 });
        expect(stats(bearer('Steel Shield', { customization: { maxHPOverride: 71 } as EquippedItem['customization'] }))).toMatchObject({ maxHp: 71, brokenThreshold: 35 });
    });

    it('materiale con SR propria e PF scritti a mano: l\'override cambia i PF, la SR torna a meta\'', () => {
        const c = bearer('Steel Shield', { customization: { material: ALLOY.id, materialGrade: 'low', maxHPOverride: 50 } as EquippedItem['customization'] });
        expect(stats(c)).toMatchObject({ maxHp: 50, brokenThreshold: 25 });
    });

    it('i danni che portano lo scudo alla SR propria lo abbassano (pulsante del pannello)', () => {
        const c = holding(bearer('Steel Shield', material('low')), 19, true);
        const onUpdate = vi.fn();
        const view = render(c, onUpdate);
        const damageOne = Array.from(view.el.querySelectorAll<HTMLButtonElement>('.shield-hp-controls button'))[0];
        act(() => { damageOne.click(); });
        expect(onUpdate.mock.calls[0][0].shieldState).toEqual({ currentHp: 18, raised: false });
        view.done();
    });
});

describe('Bonus dello scudo alzato: lo stesso numero della CA (K9-02)', () => {
    const badge = (el: HTMLElement) => Array.from(el.querySelectorAll('.slot-header .raised-badge')).map(b => b.textContent?.trim()).join('|');
    const shownBonus = (c: Character) => {
        const view = render(c);
        const result = { badge: badge(view.el), button: view.el.querySelector('.raise-shield-btn')?.textContent?.trim() ?? '' };
        view.done();
        return result;
    };

    it('Fibbia Elegante: +2 su distintivo, pulsante e «Con scudo alzato», come nella CA', () => {
        const base = bearer('Buckler');
        const c: Character = recalculateCharacter({ ...base, feats: [...base.feats, { featId: 'elegant-buckler', level: 2, source: 'class', slotType: 'class' }] });
        const raised = holding(c, 6, true);
        expect(raisedGain(c, 6)).toBe(2);
        const shown = shownBonus(raised);
        expect(shown.badge).toContain('+2');
        expect(shown.button).toContain('+2');
        const armor = getArmor()[0];
        const breakdown = getArmorClassBreakdown(c, armor, {});
        expect(breakdown.shieldBonus).toBe(2);
    });

    it('scudo torre con Andare in Copertura: +4; senza la spunta +2', () => {
        const c = bearer('Tower Shield');
        const covered: Character = { ...holding(c, 20, true), activeToggles: [TAKE_COVER_TOGGLE] };
        expect(shownBonus(covered).badge).toContain('+4');
        expect(shownBonus(holding(c, 20, true)).badge).toContain('+2');
    });
});

describe('definizioni del pacchetto in Difesa', () => {
    const plate = sanitizeCustomArmor({ id: 'custom:plate', name: 'Plate', acBonus: 4, dexCap: 1 })!;
    const buckler = sanitizeCustomShield({ id: 'custom:shield', name: 'Shield', hp: 30, acBonus: 2 })!;
    const library = { weapons: [], armors: [plate], shields: [buckler] };
    beforeEach(() => setCustomGear(library));
    afterEach(() => { localStorage.removeItem('pf2e-custom-gear'); resetCustomGearCache(); });
    const withShield = () => equipShieldFromInventory(createEmptyCharacter(), getShields().find(s => s.id === buckler.id)!);
    it('reimporta il Colpo e il materiale senza duplicare gli oggetti', () => {
        const weapon = sanitizeCustomWeapon({ id: 'custom:blade', name: 'Blade' })!;
        upsertCustomGear('weapons', weapon);
        const c = bearer('Steel Shield', material('high'));
        const item = { id: weapon.id, name: weapon.name, instanceId: 'w', bulk: 1, wielded: { hands: 1 } } as EquippedItem;
        const before = recalculateCharacter({ ...c, equipment: [...c.equipment, item] });
        const strikes = (pc: Character) => getEquippedStrikeItems(pc, getWeapons()).filter(i => i.id === weapon.id);
        const json = exportCustomPackJson();
        expect(strikes(before)).toHaveLength(1);
        expect(stats(before).maxHp).toBe(90);
        setCustomGear(emptyCustomGear());
        setCustomPack(emptyCustomPack());
        const missing = recalculateCharacter(before);
        expect(strikes(missing)).toHaveLength(0);
        expect(stats(missing).maxHp).toBe(stats(bearer('Steel Shield')).maxHp);
        expect(importCustomPackJson(json).ok).toBe(true);
        const restored = recalculateCharacter(missing);
        expect(stats(restored).maxHp).toBe(90);
        expect(strikes(restored)).toHaveLength(1);
        expect(restored.equipment).toHaveLength(before.equipment.length);
    });
    it('materiale mancante non riduce i PF degli scudi ufficiali in mano e riposti', () => {
        const c = holding(bearer('Steel Shield', material('high')), 90, false);
        const copy = { ...c.equipment[0], instanceId: 'stowed',
            customization: { ...c.equipment[0].customization, currentHP: 55 } };
        const backup = exportCustomPackJson();
        setCustomPack(emptyCustomPack());
        const missing = recalculateCharacter({ ...c, equipment: [...c.equipment, copy] });
        expect(importCustomPackJson(backup).ok).toBe(true);
        const restored = recalculateCharacter(missing);
        expect([restored.shieldState?.currentHp, stats(restored).maxHp, restored.equipment[1].customization])
            .toEqual([90, 90, expect.objectContaining({ currentHP: 55 })]);
    });
    it('armatura mancante non dà CA, si può togliere e si ripristina', () => {
        const c = recalculateCharacter(equipArmorFromInventory(createEmptyCharacter(), plate));
        setCustomGear(emptyCustomGear());
        const missing = recalculateCharacter(c);
        expect.soft(acOf(missing)).toBe(acOf(c) - 4);
        expect.soft(missing.armorClass.dexCap).toBe(99);
        const update = vi.fn();
        const { el, done } = render(missing, update);
        try {
            expect.soft(el.textContent).toContain('Missing definition');
            act(() => el.querySelector<HTMLButtonElement>('.unequip-btn')?.click());
            expect(update).toHaveBeenCalledWith(expect.objectContaining({ equippedArmor: undefined }));
        } finally { done(); }
        setCustomGear(library);
        expect(acOf(recalculateCharacter(missing))).toBe(acOf(c));
    });
    it('scudo mancante non dà CA né Colpo e si può togliere', () => {
        const c = holding(withShield(), 22, true);
        setCustomGear(emptyCustomGear());
        const missing = recalculateCharacter(c);
        expect.soft(acOf(missing)).toBe(acOf(createEmptyCharacter()));
        expect.soft(getEquippedStrikeItems(missing, getWeapons()).some(i => i.isShieldBash)).toBe(false);
        const update = vi.fn();
        const { el, done } = render(missing, update);
        try {
            expect.soft(el.textContent).toContain('Missing definition');
            act(() => el.querySelector<HTMLButtonElement>('.unequip-btn')?.click());
            expect(update).toHaveBeenCalledWith(expect.objectContaining({ equippedShield: undefined }));
        } finally { done(); }
        setCustomGear(library);
        expect(recalculateCharacter(missing).shieldState?.currentHp).toBe(22);
    });
    it('30 → 10 → 30 limita i PF senza riparare lo scudo', () => {
        const c = withShield();
        upsertCustomGear('shields', { ...buckler, hp: 10 });
        const reduced = recalculateCharacter(c);
        const { el, done } = render(reduced);
        try { expect.soft(el.textContent).toMatch(/10\s*\/\s*10/); } finally { done(); }
        setCustomGear(library);
        expect(recalculateCharacter(reduced).shieldState?.currentHp).toBe(10);
    });
});

// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getWeapons } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { getEffectByName } from '../../data/effectLibrary';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import { createActiveEffect } from '../../utils/effectInstances';
import { clearArmedModifiers, getArmedModifiers, setArmedModifier } from '../../utils/optionalRollStore';
import { getStrikeRows } from '../../utils/printStrikes';
import { recomputeRollFrom3DResults, parseDiceFormula } from '../../utils/rollFrom3DResults';
import { GlobalDiceDisplay } from '../common/GlobalDiceDisplay';
import { WeaponsPanel } from './WeaponsPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
vi.mock('@3d-dice/dice-box', () => ({
    default: class { init() { return Promise.reject(new Error('3D disattivato')); } clear() {} },
}));

let api: ReturnType<typeof useDiceRoller>;
const Probe = () => { api = useDiceRoller(); return null; };
let root: Root;
let container: HTMLDivElement;

beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.setItem('pf2e-language', 'it');
    clearArmedModifiers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

async function apri(c: Character, id: string, touchControls = false) {
    const riga = getStrikeRows(c, { language: 'it' }).find(r => r.id === id)!;
    await act(async () => {
        root.render(<LanguageProvider><DiceRollerProvider><Probe />
            <WeaponsPanel character={c} touchControls={touchControls} onCharacterUpdate={() => undefined} />
            <GlobalDiceDisplay />
        </DiceRollerProvider></LanguageProvider>);
    });
    const button = Array.from(container.querySelectorAll<HTMLButtonElement>('button.main-attack'))
        .find(b => b.getAttribute('aria-label')?.includes(riga.name))!;
    const carta = button.closest('.weapon-card')!;
    const danno = carta.querySelector('.damage-value')!.textContent!.trim();
    const attacco = button.getAttribute('aria-label');
    await act(async () => button.click());
    const tira = async (selector: string) => {
        await act(async () => container.querySelector<HTMLButtonElement>('button.weapon-action-btn.' + selector)!.click());
        return api.rolls.at(-1)!;
    };
    return { riga, danno, attacco, tira };
}

it('Maldestro 2, Pugno del Thief con Des +4, riga touch e tiro con +2 ai danni', async () => {
    const pg = createEmptyCharacter();
    const c = prepareCharacterUpdate({ ...pg, classId: getClassIdByName('Rogue')!, classSpecializationId: 'racket_thief',
        classKeyAbility: 'dex', abilityBaseScores: { dex: 16 }, abilityBoosts: { ...pg.abilityBoosts, class: 'dex' },
        conditions: [{ id: 'clumsy', value: 2 }] });
    const { riga, danno, tira } = await apri(c, 'fist', true);
    expect.soft(riga.damage).toContain('1d4+2');
    expect.soft(danno).toContain('1d4+2');
    expect((await tira('damage-btn:not(.crit-btn)')).modifier).toBe(2);
});

it('Indebolito 2, Pugno accurato con For +5 e Des +4, attacco +7 e danno +3', async () => {
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!,
        classSpecializationId: 'racket_ruffian', conditions: [{ id: 'enfeebled', value: 2 }] });
    const { riga, attacco, danno, tira } = await apri({ ...pg, abilityScores: { ...pg.abilityScores, str: 20, dex: 18 } }, 'fist');
    expect.soft(riga.attackBonus).toBe(7);
    expect.soft(attacco).toMatch(/\+7$/);
    expect.soft(danno).toContain('1d4+3');
    expect((await tira('attack-btn')).modifier).toBe(7);
});

it('Thief con Maldestro 2 e Argento Vivo Moderato, stocco con Des per colpire e For ai danni', async () => {
    const w = getWeapons().find(w => w.name === 'Rapier')!;
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!,
        classSpecializationId: 'racket_thief', conditions: [{ id: 'clumsy', value: 2 }],
        equipment: [{ id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 } }],
        activeEffects: [createActiveEffect(getEffectByName('Quicksilver Mutagen (Moderate)')!, 'argento')] });
    const { riga, attacco, danno, tira } = await apri({ ...pg, abilityScores: { ...pg.abilityScores, str: 16, dex: 18 } }, w.id);
    expect.soft(riga.attackBonus).toBe(7);
    expect.soft(attacco).toMatch(/\+7$/);
    expect.soft(danno).toContain('1d6+3');
    expect.soft((await tira('attack-btn')).modifier).toBe(7);
    expect((await tira('damage-btn:not(.crit-btn)')).modifier).toBe(3);
});

it('R10 Stratagemma con Argento Vivo, lo stocco passa da Des +2 con oggetto +2 a Int +5', async () => {
    const w = getWeapons().find(w => w.name === 'Rapier')!;
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), classId: getClassIdByName('Investigator')!,
        equipment: [{ id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 } }],
        activeEffects: [createActiveEffect(getEffectByName('Quicksilver Mutagen (Moderate)')!, 'argento')] });
    const { riga, tira } = await apri({ ...pg, abilityScores: { ...pg.abilityScores, str: 16, dex: 14, int: 20 } }, w.id);
    expect(riga.attackBonus).toBe(7);
    expect((await tira('attack-btn')).modifier).toBe(7);
    const tick = Array.from(container.querySelectorAll('.weapon-actions-section label.optional-tick')).find(l => /Stratagemma|Stratagem/i.test(l.textContent!))!;
    await act(async () => tick.querySelector('input')!.click());
    expect((await tira('attack-btn')).modifier).toBe(8);
});

it('R15 con Argento Vivo e Int +3, il Pugno resta a +8 con Des senza nota di Stratagemma Certo', async () => {
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), level: 2, classId: getClassIdByName('Investigator')!,
        feats: [{ featId: 'certain-stratagem', level: 2, source: 'class' }],
        activeEffects: [createActiveEffect(getEffectByName('Quicksilver Mutagen (Moderate)')!, 'argento')] });
    const { riga, tira } = await apri({ ...pg, abilityScores: { ...pg.abilityScores, str: 10, dex: 14, int: 16 } }, 'fist', true);
    expect(riga.attackBonus).toBe(8);
    const roll = await tira('attack-btn');
    expect(roll.modifier).toBe(8);
    expect(roll.degreeRoll?.notes?.some(n => n.source === 'Certain Stratagem')).toBeFalsy();
    const tick = Array.from(container.querySelectorAll('.weapon-actions-section label.optional-tick'))
        .find(l => l.textContent?.includes('Escogitare uno Stratagemma (Int)'));
    expect(tick?.textContent).toMatch(/[-−]1/);
    await act(async () => tick!.querySelector('input')!.click());
    const int = await tira('attack-btn');
    expect(int.modifier).toBe(7);
    expect(int.degreeRoll?.notes).toContainEqual(expect.objectContaining({ sourceIt: 'Stratagemma Certo' }));
    expect((await tira('attack-btn')).modifier).toBe(8);
});

it('R15 a parità la spunta indica Int e solo il tiro spuntato porta la nota', async () => {
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), level: 2, classId: getClassIdByName('Investigator')!,
        feats: [{ featId: 'certain-stratagem', level: 2, source: 'class' }] });
    const { tira } = await apri({ ...pg, abilityScores: { ...pg.abilityScores, str: 10, dex: 14, int: 14 } }, 'fist');
    const primo = await tira('attack-btn');
    expect(primo.degreeRoll?.notes?.some(n => n.source === 'Certain Stratagem')).toBeFalsy();
    const tick = Array.from(container.querySelectorAll('.weapon-actions-section label.optional-tick'))
        .find(l => l.textContent?.includes('Escogitare uno Stratagemma (Int)'));
    expect(tick).toBeDefined();
    await act(async () => tick!.querySelector('input')!.click());
    const secondo = await tira('attack-btn');
    expect(secondo.modifier).toBe(primo.modifier);
    expect(secondo.degreeRoll?.notes).toContainEqual(expect.objectContaining({ sourceIt: 'Stratagemma Certo', outcomes: ['failure', 'criticalFailure'] }));
});

it('il tiro ordinario con dado e il risultato 3D infliggono almeno 1 danno', async () => {
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), conditions: [{ id: 'enfeebled', value: 2 }] });
    const { tira } = await apri({ ...pg, abilityScores: { ...pg.abilityScores, str: 10 } }, 'fist');
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const roll = await tira('damage-btn:not(.crit-btn)');
    expect.soft(roll.total).toBe(1);
    const landed = recomputeRollFrom3DResults(roll, [{ sides: 4, rolls: [{ value: 1 }] }], parseDiceFormula(roll.formula));
    expect.soft(landed?.total).toBe(1);
});

it('cerbottana penalizzata, minimo 1 in stampa, riga e tiro, 2 sul critico', async () => {
    const w = getWeapons().find(w => w.name === 'Blowgun')!;
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), equipment: [
        { id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 }, customization: { bonusDamage: -2 } }] });
    const { riga, danno, tira } = await apri(pg, w.id);
    expect.soft(riga.damage).toMatch(/^1 /);
    expect.soft(danno).toBe('1');
    expect.soft((await tira('damage-btn:not(.crit-btn)')).total).toBe(1);
    expect.soft((await tira('damage-btn.crit-btn:not(.triple-btn)')).total).toBe(2);
    await act(async () => setArmedModifier({ id: 'extra', name: 'Extra', bonus: 3, bonusType: 'circumstance',
        selectors: ['damage'], conditions: [], source: 'test' }, true));
    expect((await tira('damage-btn:not(.crit-btn)')).total).toBe(2); // 1 − 2 + 3, non 1 + 3
});

it('cerbottana, il minimo si applica dopo il danno extra dello stesso tipo', async () => {
    const w = getWeapons().find(w => w.name === 'Blowgun')!;
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), equipment: [
        { id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 }, customization: {
            bonusDamage: -2, extraDamage: [{ id: 'extra', amount: '3', damageType: 'piercing' }],
        } }] });
    const { riga, danno, tira } = await apri(pg, w.id);
    expect.soft(riga.damage).toMatch(/^1\+1 /);
    expect.soft(danno).toBe('1+1');
    expect.soft((await tira('damage-btn:not(.crit-btn)')).total).toBe(2);
    expect((await tira('damage-btn.crit-btn:not(.triple-btn)')).total).toBe(4);
});

it('R11 Bomba di Colla del Ladro, la finestra non offre Attacco Furtivo', async () => {
    const w = getWeapons().find(w => w.name === 'Glue Bomb (Lesser)')!;
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!,
        classSpecializationId: 'racket_thief', equipment: [{ id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 } }] });
    await apri(pg, w.id, true);
    expect(container.querySelector('.weapon-action-btn.attack-btn')).toBeTruthy();
    expect(Array.from(container.querySelectorAll('.weapon-actions-section label.optional-tick'), l => l.textContent).join()).not.toMatch(/Attacco Furtivo|Sneak Attack/i);
});

it("R11 Bomba d'Atrofia, restano il persistente e lo spargimento separati", async () => {
    const w = getWeapons().find(w => w.name === 'Atrophy Bomb (Lesser)')!;
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!,
        equipment: [{ id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 } }] });
    await apri(pg, w.id);
    const mods = api.pendingWeaponData!.optionalModifiers!;
    expect(mods.flatMap(m => m.persistentRoll ? [m.persistentRoll.base] : []).sort()).toEqual(['1', '1d4']);
    expect(mods.some(m => m.source === 'Sneak Attack')).toBe(false);
});

it('R16 Bomba di Colla con 1d4 da fuoco, Specializzazione, Inno e Attacco Furtivo sul Colpo', async () => {
    const w = getWeapons().find(w => w.name === 'Glue Bomb (Lesser)')!;
    const c = prepareCharacterUpdate({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 7,
        activeEffects: [createActiveEffect(getEffectByName('Courageous Anthem')!, 'inno')], equipment: [
        { id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 }, customization: {
            extraDamage: [{ id: 'extra', amount: '1d4', damageType: 'fire' }],
        } }] });
    const { riga, danno, tira } = await apri(c, w.id, true);
    expect.soft(riga.damage).toBe('1d4+3 fuoco');
    expect.soft(danno).toBe('1d4+3');
    expect.soft(api.pendingWeaponData).toMatchObject({ damage: '1d4 + 3', damageType: 'fire', diceGroupTypes: ['fire'], extraTypedDice: [] });
    const furtivo = api.pendingWeaponData!.optionalModifiers?.find(m => m.source === 'Sneak Attack');
    expect.soft(furtivo?.dice).toBe('2d6');
    vi.spyOn(Math, 'random').mockReturnValue(0);
    for (const [selector, factor] of [['damage-btn:not(.crit-btn)', 1], ['damage-btn.crit-btn:not(.triple-btn)', 2], ['damage-btn.triple-btn', 3]] as const) {
        const button = container.querySelector<HTMLButtonElement>('button.weapon-action-btn.' + selector)!;
        expect.soft(button.title).toContain(factor === 1 ? '1d4+3 fuoco' : `(1d4+3)×${factor} fuoco`);
        if (furtivo) await act(async () => setArmedModifier(furtivo, true));
        const roll = await tira(selector);
        expect.soft(roll.total).toBe(6 * factor);
        expect.soft(getArmedModifiers().some(m => m.id === furtivo?.id)).toBe(false);
    }
});

it('R17 Ondata dell’Arma sulla Bomba di Colla personalizzata aggiunge 1d6 spirituale anche al critico', async () => {
    const w = getWeapons().find(w => w.name === 'Glue Bomb (Lesser)')!;
    const c = prepareCharacterUpdate({ ...createEmptyCharacter(), equipment: [
        { id: w.id, instanceId: 'colla', name: w.name, bulk: 0, wielded: { hands: 1 },
            customization: { extraDamage: [{ id: 'x', amount: '1d4', damageType: 'fire' }] } }],
        activeEffects: [createActiveEffect(getEffectByName('Weapon Surge')!, 'ondata',
            { choices: { spellEffectWeaponSurge: 'colla' }, rank: 1 })] });
    const { riga, danno, tira } = await apri(c, w.id);
    expect.soft(riga.damage).toBe('1d4 fuoco +1d6 spirituale');
    expect.soft(danno).toContain('1d6');
    expect.soft(api.pendingWeaponData?.diceGroupTypes).toEqual(['fire', 'spirit']);
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect.soft((await tira('damage-btn:not(.crit-btn)')).total).toBe(2);
    expect.soft((await tira('damage-btn.crit-btn:not(.triple-btn)')).total).toBe(4);
    expect(c.equipment[0].customization).toEqual({ extraDamage: [{ id: 'x', amount: '1d4', damageType: 'fire' }] });
});

it('Stratagemma Certo con d20 fisico, Int sulla carta e mezzo danno una volta nella finestra', async () => {
    const w = getWeapons().find(w => w.name === 'Rapier')!;
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), level: 2, classId: getClassIdByName('Investigator')!,
        feats: [{ featId: 'certain-stratagem', level: 2, source: 'class' }],
        equipment: [{ id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 } }] });
    const { tira } = await apri(pg, w.id);
    const label = (name: string, area = '.weapon-actions-section') => Array.from(container.querySelectorAll(area + ' label.optional-tick'))
        .find(l => l.textContent?.includes(name));
    const int = () => label('Escogitare uno Stratagemma (Int)')!.querySelector('input')!;
    const certain = 'Stratagemma Certo';
    expect(label(certain)).toBeUndefined();
    await act(async () => int().click());
    expect.soft(label(certain, '.weapon-card')).toBeDefined();
    expect(label(certain)).toBeDefined();
    await act(async () => label(certain)!.querySelector('input')!.click());
    await act(async () => int().click());
    expect(label(certain)).toBeUndefined();
    await act(async () => int().click());
    expect(label(certain)!.querySelector('input')!.checked).toBe(false);
    await act(async () => label(certain)!.querySelector('input')!.click());
    expect(container.querySelector<HTMLButtonElement>('button.weapon-action-btn.damage-btn')!.title).toContain('½ 1d6');
    expect(await tira('damage-btn:not(.crit-btn)')).toMatchObject({ formula: '1d6', halved: true });
    expect(getArmedModifiers().some(m => m.halfOnMiss || m.outcomeNotes)).toBe(false);
    expect((await tira('damage-btn:not(.crit-btn)')).halved).toBeFalsy();
});

for (const delta of [1, 10]) {
    it(`R18 Bomba di Colla e Stratagemma Certo, CA superiore di ${delta}, solo metà del Colpo Strategico`, async () => {
        const w = getWeapons().find(w => w.name === 'Glue Bomb (Lesser)')!;
        const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), level: 2, classId: getClassIdByName('Investigator')!,
            feats: [{ featId: 'certain-stratagem', level: 2, source: 'class' }],
            equipment: [{ id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 },
                customization: { extraDamage: [{ id: 'x', amount: '1d4', damageType: 'fire' }] } }] });
        const { riga, danno, tira } = await apri({ ...pg, abilityScores: { ...pg.abilityScores, dex: 14, int: 18 } }, w.id);
        expect(riga.damage).toBe('1d4 fuoco');
        expect(danno).toBe('1d4');
        const spunta = async (testo: string) => {
            const label = Array.from(container.querySelectorAll('.weapon-actions-section label.optional-tick'))
                .find(l => l.textContent?.includes(testo))!;
            await act(async () => label.querySelector('input')!.click());
        };
        vi.spyOn(Math, 'random').mockReturnValue(0.55);
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 500)); });
        const manca = async () => {
            const attacco = await tira('attack-btn');
            const input = container.querySelector<HTMLInputElement>('.save-outcome input')!;
            await act(async () => {
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, String(attacco.total + delta));
                input.dispatchEvent(new Event('input', { bubbles: true }));
            });
            return attacco.modifier;
        };
        const pulsanti = Array.from(container.querySelectorAll<HTMLButtonElement>('button.weapon-action-btn.damage-btn'));
        expect(await manca()).toBe(riga.attackBonus);
        expect(container.querySelector('.weapon-actions-section')?.textContent).not.toContain('Stratagemma Certo');
        expect(pulsanti.map(b => b.disabled)).toEqual([true, true, true]);
        await spunta('Escogitare uno Stratagemma (Int)');
        expect(await manca()).toBe(riga.attackBonus + 2);
        expect(pulsanti.map(b => b.disabled)).toEqual([true, true, true]);
        await spunta('Stratagemma Certo');
        expect(pulsanti.map(b => b.disabled)).toEqual([false, true, true]);
        expect(pulsanti[0].title).toContain('½ 1d6 fuoco');
        expect(pulsanti[0].title).not.toContain('1d4');
        const tiro = await tira('damage-btn:not(.crit-btn)');
        expect(tiro).toMatchObject({ formula: '1d6', halved: true, total: 2 });
        expect(tiro.label).toContain('fuoco');
        expect(getArmedModifiers().some(m => m.halfOnMiss)).toBe(false);
    });
}

it('R16 con un fallimento noto l’extra non si tira, a segno i due tipi restano separati', async () => {
    const w = getWeapons().find(w => w.name === 'Glue Bomb (Lesser)')!;
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), equipment: [
        { id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 }, customization: {
            extraDamage: [{ id: 'x', amount: '3', damageType: 'fire' }, { id: 'y', amount: '2', damageType: 'cold' }],
        } }] });
    const { riga, tira } = await apri(pg, w.id);
    expect(riga.damage).toBe('3 fuoco +2 freddo');
    vi.spyOn(Math, 'random').mockReturnValue(0.45);
    // Let the mocked 3D box finish its failed initialization before entering the AC.
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 500)); });
    const attacco = await tira('attack-btn');
    const input = container.querySelector<HTMLInputElement>('.save-outcome input')!;
    const ca = async (delta: number) => act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, String(attacco.total + delta));
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const disabilitati = () => Array.from(container.querySelectorAll<HTMLButtonElement>('button.weapon-action-btn.damage-btn'), b => b.disabled);
    await ca(1);
    expect(disabilitati()).toEqual([true, true, true]);
    await ca(0);
    expect(disabilitati()).toEqual([false, false, false]);
    expect(await tira('damage-btn.crit-btn:not(.triple-btn)')).toMatchObject({ total: 6, typedExtras: [{ damageType: 'cold', value: 4 }] });
});

it('R16 il minimo segue le penalità e la precisione della bomba, prima del critico', async () => {
    const w = getWeapons().find(w => w.name === 'Glue Bomb (Lesser)')!;
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), equipment: [
        { id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 }, customization: {
            bonusDamage: -5, extraDamage: [{ id: 'p', amount: '2', damageType: 'precision' }, { id: 'x', amount: '3', damageType: 'fire' }],
        } }] });
    const { riga, tira } = await apri(pg, w.id);
    expect.soft(riga.damage).toBe('1 fuoco');
    expect.soft((await tira('damage-btn.crit-btn:not(.triple-btn)')).total).toBe(2);
    await act(async () => setArmedModifier({ id: 'extra', name: 'Extra', bonus: 3, bonusType: 'circumstance',
        selectors: ['damage'], conditions: [], source: 'test' }, true));
    expect((await tira('damage-btn:not(.crit-btn)')).total).toBe(3);
});

it('R12 cerbottana con +2 precisione, la stampa distingue la base e il tiro vale 3', async () => {
    const w = getWeapons().find(w => w.name === 'Blowgun')!;
    const pg = prepareCharacterUpdate({ ...createEmptyCharacter(), equipment: [
        { id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 }, customization: {
            extraDamage: [{ id: 'extra', amount: '2', damageType: 'precision' }],
        } }] });
    const { riga, tira } = await apri(pg, w.id);
    expect.soft(riga.damage).toMatch(/^1 .*\+2 precisione$/i);
    const normale = await tira('damage-btn:not(.crit-btn)');
    expect.soft(normale.total).toBe(3);
    expect.soft(normale.labelParts).toContainEqual({ en: '+2 precision', it: '+2 precisione' });
    expect((await tira('damage-btn.crit-btn:not(.triple-btn)')).total).toBe(6);
});

it('Bomba di Colla con Inno, nessun danno diretto né tiro critico', async () => {
    const weapon = getWeapons().find(w => w.name === 'Glue Bomb (Lesser)')!;
    const c = prepareCharacterUpdate({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!,
        equipment: [{ id: weapon.id, name: weapon.name, bulk: 0, wielded: { hands: 1 } }],
        activeEffects: [createActiveEffect(getEffectByName('Courageous Anthem')!, 'inno')] });
    const { riga, danno } = await apri(c, weapon.id);
    expect.soft(riga.damage).toBe('');
    expect.soft(danno).toBe('');
    const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('button.weapon-action-btn.damage-btn'));
    expect(buttons.map(b => b.disabled)).toEqual([true, true, true]);
});

it('Inno di Coraggio, cerbottana da 1 a 2 in stampa, riga e tiro senza dadi', async () => {
    const weapon = getWeapons().find(w => w.name === 'Blowgun')!;
    const c = prepareCharacterUpdate({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!,
        equipment: [{ id: weapon.id, name: weapon.name, bulk: 0, wielded: { hands: 1 } }],
        activeEffects: [createActiveEffect(getEffectByName('Courageous Anthem')!, 'inno')] });
    const { riga, danno, tira } = await apri(c, weapon.id);
    expect.soft(riga.damage).toMatch(/^2 /);
    expect.soft(danno).toBe('2');
    expect(await tira('damage-btn:not(.crit-btn)')).toMatchObject({ rolls: [], total: 2 });
    expect(await tira('damage-btn.crit-btn:not(.triple-btn)')).toMatchObject({ rolls: [], total: 4 });
});

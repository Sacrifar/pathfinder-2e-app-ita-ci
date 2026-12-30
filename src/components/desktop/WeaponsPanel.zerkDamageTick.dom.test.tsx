// @vitest-environment happy-dom
/**
 * Zerk, stadio 1: «if you have an addiction to zerk, your melee weapon and unarmed attacks deal an extra 2 damage during the first round of a combat
 * encounter». La catena vera (effetto acceso → pannello Armi → finestra dei dadi → spunta → tiro dei danni): +2 al Colpo in mischia, niente al Colpo
 * a distanza. La dose non è nell'inventario: l'effetto dura più di lei.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../types';
import { ancestries } from '../../data';
import { getWeapons } from '../../data/pf2e-loader';
import { getClassIdByName } from '../../data/classMetadata';
import { getEffectByName } from '../../data/effectLibrary';
import { activateLibraryEffect } from '../../utils/compositionDuration';
import { createActiveEffect } from '../../utils/effectInstances';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
import { GlobalDiceDisplay } from '../common/GlobalDiceDisplay';
import { WeaponsPanel } from './WeaponsPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

const fighter = (): Character => {
    const weapon = (name: string) => {
        const w = getWeapons().find(x => x.name === name)!;
        return { id: w.id, instanceId: `i-${w.id}`, name, bulk: 0, quantity: 1, wielded: { hands: name === 'Longbow' ? 2 : 1 } } as unknown as EquippedItem;
    };
    const zerk = getEffectByName('Zerk (Stage 1)')!;
    return recalculateCharacter(activateLibraryEffect(recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 8, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        equipment: [weapon('Dagger'), weapon('Longbow')],
    } as unknown as Character), createActiveEffect(zerk, 'zerk-1')));
};

/** Apre il Colpo dal pannello Armi, spunta (se chiesto) la voce dello Zerk e tira i danni: il modificatore del tiro e se la spunta c'era */
async function rollDamage(weaponName: string, ticked: boolean) {
    localStorage.setItem('pf2e-language', 'en');
    vi.spyOn(Math, 'random').mockReturnValue(0);
    clearArmedModifiers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
        root.render(<LanguageProvider><DiceRollerProvider><Probe /><WeaponsPanel character={fighter()} onCharacterUpdate={() => undefined} /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>);
    });
    const attack = Array.from(container.querySelectorAll<HTMLButtonElement>('button.attack-btn.main-attack')).find(b => (b.getAttribute('aria-label') ?? '').includes(weaponName));
    await act(async () => { attack!.click(); });
    // La spunta nella finestra dei dadi (non quelle compatte delle carte dietro)
    const label = Array.from(document.querySelectorAll('label')).filter(l => /addicted to zerk/i.test(l.textContent ?? '')).at(-1);
    if (ticked && label) await act(async () => { label.querySelector<HTMLInputElement>('input')!.click(); });
    const damage = container.querySelector<HTMLButtonElement>('button.weapon-action-btn.damage-btn:not(.crit-btn)');
    await act(async () => { damage!.click(); });
    const roll = api.rolls[api.rolls.length - 1];
    return { modifier: roll.modifier, offered: !!label, label: roll.label };
}

const close = async () => {
    await act(async () => { root.unmount(); });
    document.body.innerHTML = '';
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
};

afterEach(close);

it('il nome nel pannello dei dadi comprende le rune della carta', async () => {
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    const c = fighter();
    const equipment = c.equipment.map(item => ({ ...item, runes: { potencyRune: 1, strikingRune: 'striking' as const } }));
    await act(async () => {
        root.render(<LanguageProvider><DiceRollerProvider><WeaponsPanel character={{ ...c, equipment }} onCharacterUpdate={vi.fn()} /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>);
    });
    const card = [...container.querySelectorAll('.weapon-card')].find(el => el.querySelector('.weapon-name')?.textContent?.includes('Dagger'))!;
    await act(async () => card.querySelector<HTMLButtonElement>('.main-attack')!.click());
    expect(card.querySelector('.weapon-name')?.textContent).toContain('+1 Striking');
    expect(container.querySelector('.weapon-actions-title')?.textContent).toBe(card.querySelector('.weapon-name')?.textContent);
});

describe('Zerk, dipendenza: la spunta sui danni', () => {
    it('Colpo in mischia: spuntata aggiunge +2 al tiro dei danni', async () => {
        const off = await rollDamage('Dagger', false);
        await close();
        const on = await rollDamage('Dagger', true);
        expect(off.offered).toBe(true);
        expect(on.modifier).toBe(off.modifier + 2);
        expect(on.label).toContain('Zerk');
    });

    it('Colpo a distanza: nessun +2', async () => {
        const off = await rollDamage('Longbow', false);
        await close();
        const on = await rollDamage('Longbow', true);
        expect(on.modifier).toBe(off.modifier);
    });
});

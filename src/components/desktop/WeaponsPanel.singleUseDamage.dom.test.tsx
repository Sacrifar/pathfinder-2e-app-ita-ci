// @vitest-environment happy-dom
/**
 * QA n264: l'attivazione a uso singolo di un'arma (Retribuzione Divina di Spaccacielo, Pistone dei Guanti) si spegne quando si apre
 * la finestra dei dadi, ma il suo dado lo armava solo il tiro per colpire: premendo subito il danno (d20 tirato con i dadi veri)
 * l'attivazione era persa e il dado mancava. La catena vera: pannello Armi → finestra dei dadi → pulsanti.
 */
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../types';
import { ancestries } from '../../data';
import { getFeats, getWeapons } from '../../data/pf2e-loader';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { setSituationToggle } from '../../utils/situationalToggles';
import { clearArmedModifiers, getArmedForScope } from '../../utils/optionalRollStore';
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

const fighter = (weaponName: string, toggle: string | undefined): Character => {
    const w = getWeapons().find(x => x.name === weaponName)!;
    const base = recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 13, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        equipment: [{ id: w.id, instanceId: `i-${w.id}`, name: weaponName, bulk: 1, quantity: 1, wielded: { hands: w.hands } } as unknown as EquippedItem],
    } as unknown as Character);
    return toggle ? recalculateCharacter(setSituationToggle(base, toggle, true)) : base;
};

/** La scheda tiene le modifiche del pannello (la spunta spesa all'apertura), come nell'app */
const Sheet = ({ start }: { start: Character }) => {
    const [character, setCharacter] = useState(start);
    return <><WeaponsPanel character={character} onCharacterUpdate={setCharacter} /><GlobalDiceDisplay /></>;
};

const click = async (el: HTMLElement) => { await act(async () => { el.click(); }); };
const inWindow = (selector: string) => container.querySelector<HTMLButtonElement>(selector)!;
// Per testo: l'Iris del Cielo ha prima, con la stessa classe, il pulsante del danno persistente
const damageButton = () => Array.from(container.querySelectorAll<HTMLButtonElement>('button.damage-btn:not(.crit-btn)'))
    .find(b => b.textContent?.trim() === 'Damage')!;
const critButton = () => inWindow('button.weapon-action-btn.crit-btn');
const attackButton = () => Array.from(container.querySelectorAll<HTMLButtonElement>('.weapon-actions-section button'))
    .find(b => (b.getAttribute('title') ?? '').startsWith('Attack (1d20'))!;
const last = () => api.rolls[api.rolls.length - 1];

/** Apre il Colpo dal pannello Armi */
async function open(weaponName: string, toggle?: string, as: (c: Character) => Character = c => c) {
    localStorage.setItem('pf2e-language', 'en');
    vi.spyOn(Math, 'random').mockReturnValue(0);
    clearArmedModifiers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
        root.render(<LanguageProvider><DiceRollerProvider><Probe /><Sheet start={recalculateCharacter(as(fighter(weaponName, toggle)))} /></DiceRollerProvider></LanguageProvider>);
    });
    const strike = Array.from(container.querySelectorAll<HTMLButtonElement>('button.attack-btn.main-attack')).find(b => (b.getAttribute('aria-label') ?? '').includes(weaponName));
    await click(strike!);
}

const close = async () => {
    await act(async () => { root.unmount(); });
    document.body.innerHTML = '';
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
};

afterEach(close);

// La catena vera del rilievo M1: Investigatore con Stratagemma Certo, attivazione accesa, Colpo mancato
describe('Duchy Defender con Stratagemma Certo', () => {
    it('sul fallimento i 2d8 si sommano interi al danno dimezzato', async () => {
        const feat = getFeats().find(f => f.name === 'Certain Stratagem')!;
        await open('Duchy Defender', 'alkenstar-criminal', c => ({ ...c, classId: getClassIdByName('Investigator')!, feats: [{ featId: feat.rawId || feat.id, level: 2, source: 'class' }] } as unknown as Character));
        // Certain Stratagem requires a missed Strike that used Intelligence.
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 500)); });
        const devise = Array.from(container.querySelectorAll('.weapon-actions-section label.optional-tick'))
            .find(l => l.textContent?.includes('Devise a Stratagem (Int)'))!;
        await click(devise.querySelector<HTMLInputElement>('input')!);
        await click(attackButton());
        expect(last().degreeRoll?.notes?.some(n => n.source === 'Certain Stratagem')).toBe(true);
        const tick = Array.from(container.querySelectorAll('label.optional-tick')).filter(l => l.textContent?.includes('½') && l.textContent.includes('Certain Stratagem')).pop()!;
        expect(tick.closest('.weapon-actions-section')).not.toBeNull();
        await click(tick.querySelector<HTMLInputElement>('input')!);
        expect(getArmedForScope(api.pendingWeaponData!.scopeKey).map(m => m.id).join()).toContain('certain-stratagem');
        await click(damageButton());
        const roll = last();
        expect(roll.formula).toBe('4d6+2d8');
        // dadi a 1: i 4d6 dimezzati, i 2d8 interi
        expect(roll.total).toBe(2 + 2);
        expect(roll.label).toContain('+2d8 Duchy Defender');
    });
});

// Ogni attivazione di un'arma i cui dadi il Colpo arma da sé (l'Iris del Cielo è a distanza: selettore `ranged-damage`)
describe.each([
    ['Skysunder', 'divine-retribution', '1d4'],
    ['Piston Gauntlets', 'piston-gauntlet', '2d4'],
    ['Iris of the Sky', 'solar-flame', '1d6'],
    ['Hydra Head Club', 'reactive-snap', '1d6'],
    ['Carver-cutter', 'chop-down', '2d6'],
    ['Duchy Defender', 'alkenstar-criminal', '2d8'],
])('%s: l\'attivazione spesa dal Colpo entra nel danno', (weapon, toggle, die) => {
    const plainDamage = async () => {
        await open(weapon);
        await click(damageButton());
        const formula = last().formula;
        await close();
        return formula;
    };

    it('danno senza tiro per colpire: il dado dell\'attivazione c\'è, nella formula e nel titolo del pulsante', async () => {
        const plain = await plainDamage();
        await open(weapon, toggle);
        expect(damageButton().getAttribute('title')).toContain(`+${die}`);
        expect(critButton().getAttribute('title')).toContain(`+${die}`);
        await click(damageButton());
        expect(last().formula).toBe(`${plain}+${die}`);
    });

    it('solo Duchy Defender dice «quando danneggia»: la sua spunta vale anche sul danno da fallimento', async () => {
        await open(weapon, toggle);
        await click(damageButton());
        const ticks = last().weaponData!.optionalModifiers!.filter(m => m.armOnAttack);
        expect(ticks.map(m => !!m.onAnyDamage)).toEqual([weapon === 'Duchy Defender']);
    });

    it('tiro per colpire e poi danno: il dado una volta sola', async () => {
        const plain = await plainDamage();
        await open(weapon, toggle);
        await click(attackButton());
        await click(damageButton());
        expect(last().formula).toBe(`${plain}+${die}`);
    });

    it('spunta messa a mano e poi danno senza tiro per colpire: il dado una volta sola', async () => {
        const plain = await plainDamage();
        await open(weapon, toggle);
        const tick = Array.from(container.querySelectorAll('label.optional-tick')).find(l => l.textContent?.includes(die))!;
        await click(tick.querySelector<HTMLInputElement>('input')!);
        await click(damageButton());
        expect(last().formula).toBe(`${plain}+${die}`);
    });

    it('spunta messa e tolta a mano, senza tiro per colpire: il danno non la rimette', async () => {
        const plain = await plainDamage();
        await open(weapon, toggle);
        const box = Array.from(container.querySelectorAll('label.optional-tick')).find(l => l.textContent?.includes(die))!.querySelector<HTMLInputElement>('input')!;
        await click(box);
        await click(box);
        expect(damageButton().getAttribute('title')).not.toContain(`+${die}`);
        await click(damageButton());
        expect(last().formula).toBe(plain);
    });

    it('spunta tolta a mano dopo il tiro per colpire: il danno non la rimette', async () => {
        const plain = await plainDamage();
        await open(weapon, toggle);
        await click(attackButton());
        const tick = Array.from(container.querySelectorAll('label.optional-tick')).find(l => l.textContent?.includes(die))!;
        await click(tick.querySelector<HTMLInputElement>('input')!);
        await click(damageButton());
        expect(last().formula).toBe(plain);
    });
});

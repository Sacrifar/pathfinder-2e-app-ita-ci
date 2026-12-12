// @vitest-environment happy-dom
/**
 * Uno con gli Spiriti con l'interruttore del danno spirituale: la catena vera (pannello Armi → finestra dei dadi → tiro dei danni) tira il Colpo nel tipo
 * spirituale; il +1 della Trance spirituale, dello stesso tipo, sta nel totale e non torna come voce a parte.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import type { Character } from '../../types/character';
import { getEffectByName } from '../../data/effectLibrary';
import { createActiveEffect, defaultEffectChoices } from '../../utils/effectInstances';
import { activateLibraryEffect } from '../../utils/compositionDuration';
import { setSituationToggle } from '../../utils/situationalToggles';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
import { getFeats, getWeapons } from '../../data/pf2e-loader';
import { setStrikeStance } from '../../utils/grantedUnarmedStrikes';
import { getEquippedStrikeItems, getStrikeLine } from '../../utils/strikeData';
import { buildQaFixture } from '../../utils/__fixtures__/qaFixtureBuilder';
import { QA_SPECS_INNATI5 } from '../../utils/__fixtures__/qaFixturesInnati5';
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

const switchOn = (c: Character, name: string): Character => {
    const def = getEffectByName(name)!;
    return recalculateCharacter(activateLibraryEffect(c, createActiveEffect(def, `t-${def.id}`, { choices: defaultEffectChoices(def) })));
};
const invoker = (spiritToggle: boolean): Character => {
    const base = buildQaFixture(QA_SPECS_INNATI5.find(s => s.file === 'I5a-guerriero-invocatore-L16')!);
    const on = ['Enter Spirit Trance', 'One with the Spirits'].reduce(switchOn, base);
    return spiritToggle ? recalculateCharacter(setSituationToggle(on, 'one-with-the-spirits-damage', true)) : on;
};

const withCustomType = (c: Character, customDamageType: string): Character =>
    recalculateCharacter({ ...c, equipment: c.equipment!.map(e => (e.name === 'Dagger' ? { ...e, customization: { customDamageType } } : e)) } as Character);
const withCustomFire = (c: Character): Character => withCustomType(c, 'fire');

/** Lo stesso personaggio con la Posizione della Gru accesa: i suoi Colpi sono solo quelli della posizione */
const inCraneStance = (c: Character): Character => {
    const feat = getFeats().find(f => f.name === 'Crane Stance')!;
    const withFeat = { ...c, feats: [...c.feats, { featId: feat.rawId || feat.id, level: 4, slotType: 'class' } as Character['feats'][number]] };
    return recalculateCharacter(setStrikeStance(withFeat, 'stance:crane-stance', true));
};

/** Il danno scritto sulla scheda dell'arma */
const dagger = (c: Character): string => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { weaponData: { name: string } }).weaponData.name === 'Dagger')!;
    return getStrikeLine(c, item, { language: 'en', t: (k: string) => k }).damageText;
};

/** Dadi, modificatore e totale del tiro (con `Math.random` a 0 ogni dado fa 1): non dipende da come è scritta la formula */
const numbers = (roll: Api['rolls'][number]) => ({ dice: roll.rolls.map(r => `${r.count}d${r.sides}`), modifier: roll.modifier, total: roll.total });

/** Apre il Colpo dal pannello Armi e tira i danni dalla finestra dei dadi: il tiro prodotto */
async function rollDamage(character: Character, weaponName: string, lang: 'en' | 'it' = 'en') {
    localStorage.setItem('pf2e-language', lang);
    vi.spyOn(Math, 'random').mockReturnValue(0);
    clearArmedModifiers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
        root.render(<LanguageProvider><DiceRollerProvider><Probe /><WeaponsPanel character={character} onCharacterUpdate={() => undefined} /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>);
    });
    const attack = Array.from(container.querySelectorAll<HTMLButtonElement>('button.attack-btn.main-attack')).find(b => (b.getAttribute('aria-label') ?? '').includes(weaponName));
    expect(attack, `pulsante del Colpo ${weaponName}`).toBeTruthy();
    await act(async () => { attack!.click(); });
    const damage = container.querySelector<HTMLButtonElement>('button.weapon-action-btn.damage-btn:not(.crit-btn)');
    expect(damage, 'pulsante dei danni').toBeTruthy();
    const title = damage!.getAttribute('title') ?? '';
    await act(async () => { damage!.click(); });
    return { title, roll: api.rolls[api.rolls.length - 1] };
}

afterEach(async () => {
    await act(async () => { root.unmount(); });
    document.body.innerHTML = '';
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('Uno con gli Spiriti: tiro dei danni nella finestra dei dadi', () => {
    it('interruttore spento: il pugnale tira perforante, con il +1 spirituale della Trance a parte', async () => {
        const { title, roll } = await rollDamage(invoker(false), 'Dagger');
        expect(title).toContain('piercing');
        expect(roll.label).toContain('piercing');
        expect(roll.typedExtras).toEqual([{ damageType: 'spirit', value: 1 }]);
        expect(numbers(roll)).toEqual({ dice: ['1d4'], modifier: 11, total: 12 });
    });

    it.each([
        ['Dagger', '1d4', 12],
        ['Longbow', '1d8', 6],
    ])('interruttore acceso: %s tira spirituale (%s+%i), senza voci di altro tipo', async (weaponName, die, modifier) => {
        const { title, roll } = await rollDamage(invoker(true), weaponName);
        expect(title).toContain('spirit');
        expect(title).not.toContain('piercing');
        expect(roll.label).toContain('(spirit)');
        expect(roll.label).not.toContain('piercing');
        expect(roll.weaponData?.damageType).toBe('spirit');
        expect(numbers(roll)).toEqual({ dice: [die], modifier, total: modifier + 1 });
        expect(roll.typedExtras ?? []).toEqual([]);
    });

    it('interruttore acceso su un\'arma con tipo di danno personalizzato: tira comunque spirituale', async () => {
        const base = invoker(true);
        const custom = withCustomFire(base);
        const { title, roll } = await rollDamage(custom, 'Dagger');
        expect(title).toContain('spirit');
        expect(title).not.toContain('fire');
        expect(roll.weaponData?.damageType).toBe('spirit');
        expect(numbers(roll)).toEqual({ dice: ['1d4'], modifier: 12, total: 13 });
        // la scheda dell'arma dice lo stesso del tiro, e la personalizzazione salvata resta
        expect(dagger(custom)).toBe('1d4+12 spirit');
        expect(custom.equipment!.find(e => e.name === 'Dagger')!.customization).toEqual({ customDamageType: 'fire' });
    });

    it('interruttore spento: il tipo personalizzato dell\'arma vale ancora, sulla scheda e nel tiro', async () => {
        const custom = withCustomFire(invoker(false));
        expect(dagger(custom)).toBe('1d4+11 fire +1 spirit');
        const { roll } = await rollDamage(custom, 'Dagger');
        expect(roll.weaponData?.damageType).toBe('fire');
    });

    it('arma versatile con il tipo scelto a mano (pugnale tagliente): l\'interruttore acceso tira spirituale, la scelta resta salvata', async () => {
        expect(getWeapons().find(w => w.name === 'Dagger')!.traits).toContain('versatile-s');
        const off = withCustomType(invoker(false), 'slashing');
        expect(dagger(off)).toBe('1d4+11 slashing +1 spirit');
        const on = withCustomType(invoker(true), 'slashing');
        expect(dagger(on)).toBe('1d4+12 spirit');
        const { title, roll } = await rollDamage(on, 'Dagger');
        expect(title).not.toContain('slashing');
        expect(roll.weaponData?.damageType).toBe('spirit');
        expect(numbers(roll)).toEqual({ dice: ['1d4'], modifier: 12, total: 13 });
        expect(on.equipment!.find(e => e.name === 'Dagger')!.customization).toEqual({ customDamageType: 'slashing' });
    });

    it.each([
        ['spento', 'bludgeoning', false],
        ['acceso', 'spirit', true],
    ])('Colpo di una posizione (Ala della Gru), interruttore %s: tira %s', async (_name, type, toggle) => {
        const stance = inCraneStance(invoker(toggle));
        // in posizione c'è il Colpo della posizione al posto di pugno e armi
        const names = getEquippedStrikeItems(stance, getWeapons()).map(i => (i as { weaponData: { name: string } }).weaponData.name);
        expect(names[0]).toBe('Crane Wing');
        expect(names).not.toContain('Fist');
        const { title, roll } = await rollDamage(stance, 'Crane Wing');
        expect(title).toContain(type);
        expect(roll.weaponData?.damageType).toBe(type);
        // il +1 spirituale della Trance: a parte se il Colpo è contundente, nel totale se è spirituale
        expect(roll.typedExtras ?? []).toEqual(toggle ? [] : [{ damageType: 'spirit', value: 1 }]);
        expect(numbers(roll).dice).toEqual([expect.stringMatching(/d6$/)]);
    });

    it('Colpo di una posizione: il +1 spirituale passa dalla voce a parte al modificatore', async () => {
        const off = await rollDamage(inCraneStance(invoker(false)), 'Crane Wing');
        const offModifier = off.roll.modifier;
        await act(async () => { root.unmount(); });
        document.body.innerHTML = '';
        const on = await rollDamage(inCraneStance(invoker(true)), 'Crane Wing');
        expect(on.roll.modifier).toBe(offModifier + 1);
    });

    it('interruttore acceso, scheda in italiano: il tiro dice «spirituale»', async () => {
        const { roll } = await rollDamage(invoker(true), 'Pugnale', 'it');
        expect(roll.label).toContain('(spirituale)');
        expect(roll.label).not.toContain('perforante');
    });
});

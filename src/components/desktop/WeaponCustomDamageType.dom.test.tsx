// @vitest-environment happy-dom
/**
 * «Tipo danno personalizzato» è un testo libero: col suggerimento in italiano il giocatore scrive «tagliente». Un tipo di danno scritto nella
 * lingua dell'interfaccia si salva col tipo canonico inglese, così Colpo, carta e tiro lo riconoscono; un altro testo resta com'è.
 * Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import type { WeaponRollData } from '../../types/dice';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem, WeaponCustomization, WeaponExtraDamage } from '../../types';
import { classes, getWeapons } from '../../data';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { customDamageTypeFromText, customDamageTypeText } from '../../utils/customDamageType';
import { calculateDamageBreakdown } from '../../utils/damageBreakdown';
import { getWeaponDamageParts } from '../../utils/pf2e-math';
import { WeaponOptionsModal } from './WeaponOptionsModal';
import { WeaponsPanel } from './WeaponsPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
vi.mock('../common/OptionalModifierTicks', () => ({ OptionalModifierTicks: () => null, default: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement | null = null;
let root: Root | null = null;
const unmount = () => {
    if (root) act(() => { root!.unmount(); });
    root = null;
    container?.remove();
    container = null;
    document.body.innerHTML = '';
};
let language = 'it';
beforeEach(() => {
    language = 'it';
    localStorage.clear();
});
afterEach(() => {
    unmount();
    vi.restoreAllMocks();
    localStorage.clear();
});

const mount = (element: ReactElement) => {
    unmount();
    localStorage.setItem('pf2e-language', language);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => { root!.render(<LanguageProvider><DiceRollerProvider>{element}</DiceRollerProvider></LanguageProvider>); });
};
const all = <T extends HTMLElement = HTMLElement>(selector: string): T[] => Array.from(document.body.querySelectorAll<T>(selector));
const click = (node: HTMLElement | undefined | null, what: string) => {
    expect(node, what).toBeTruthy();
    act(() => { node!.click(); });
};
const text = (node: Element | undefined | null) => (node?.textContent ?? '').replace(/\s+/g, ' ').trim();

const noop = () => {};
const rich = (): Character => ({
    ...recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5 } as Character),
    currency: { pp: 0, gp: 9000, sp: 0, cp: 0 },
});
/** La mazza è contundente: se il tipo scritto vale, il Colpo diventa tagliente e il +2 tagliente si somma al totale */
const mace = () => getWeapons().find(w => w.name === 'Mace')!;
const slashingExtra: WeaponExtraDamage[] = [{ id: 'x', amount: '2', damageType: 'slashing' }];
const maceEntry = (customization: Partial<WeaponCustomization>) => ({
    id: mace().id, instanceId: 'a', name: mace().name, bulk: mace().bulk, invested: false, worn: false, wielded: { hands: 1 },
    customization: { extraDamage: slashingExtra, ...customization },
}) as unknown as EquippedItem;
const savedType = (item: EquippedItem) => (item.customization as WeaponCustomization).customDamageType;

const typeField = () => all<HTMLInputElement>('input.option-input').find(i => i.placeholder === (language === 'it' ? 'contundente' : 'bludgeoning'))!;
const write = (node: HTMLInputElement, value: string) => act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(node, value);
    node.dispatchEvent(new Event('input', { bubbles: true }));
});

/** Apre le opzioni della mazza, scrive (se richiesto) nel campo del tipo e preme «Salva senza pagare» */
const saveFromWindow = (item: EquippedItem, typed?: string): { saved: EquippedItem; shown: string } => {
    const saved: EquippedItem[] = [];
    mount(<WeaponOptionsModal character={rich()} weapon={mace()} equippedWeapon={item} onClose={noop} onSave={i => saved.push(i)} onBuyRunes={noop} />);
    if (typed !== undefined) write(typeField(), typed);
    const shown = typeField().value;
    click(all('.modal-actions .give-btn')[0], '«Salva senza pagare»');
    return { saved: saved.at(-1)!, shown };
};

/** La carta del Colpo in «Armi» e i dati del tiro che il suo pulsante d'attacco passa ai dadi */
const cardAndRoll = (item: EquippedItem): { card: string; roll: Pick<WeaponRollData, 'damageType' | 'damage'> } => {
    let pending: WeaponRollData | null = null;
    const Spy = () => { pending = useDiceRoller().pendingWeaponData; return null; };
    mount(<><WeaponsPanel character={{ ...rich(), equipment: [item] }} onCharacterUpdate={noop} /><Spy /></>);
    const card = all('.weapon-card').find(n => text(n).includes(mace().nameIt!) || text(n).includes(mace().name));
    expect(card, 'carta della mazza').toBeDefined();
    const shown = text(card!.querySelector('.damage-value'));
    click(card!.querySelector<HTMLElement>('button.attack-btn.main-attack'), 'tiro d’attacco');
    const roll = pending as WeaponRollData | null;
    expect(roll, 'il tiro non ha ricevuto i dati dell’arma').toBeTruthy();
    return { card: shown, roll: { damageType: roll!.damageType, damage: roll!.damage } };
};

describe('tipo di danno scritto in italiano', () => {
    it.each(['tagliente', 'Tagliente', ' TAGLIENTE ', 'slashing'])('«%s» si salva come slashing', typed => {
        expect(savedType(saveFromWindow(maceEntry({}), typed).saved)).toBe('slashing');
    });

    it('carta e tiro lo trattano come tagliente: stesso Colpo del tipo canonico, col +2 tagliente sommato', () => {
        const { saved } = saveFromWindow(maceEntry({}), 'Tagliente');
        const written = cardAndRoll(saved);
        const canonical = cardAndRoll(maceEntry({ customDamageType: 'slashing' }));
        expect(written.roll.damageType).toBe('slashing');
        expect(written).toEqual(canonical);
        expect(written.card).not.toMatch(/\+ ?2 tagliente/i);
    });

    it('in inglese, «Slashing» si salva minuscolo', () => {
        language = 'en';
        expect(savedType(saveFromWindow(maceEntry({}), 'Slashing').saved)).toBe('slashing');
    });

    it('un testo che non è un tipo di danno resta com’è', () => {
        expect(savedType(saveFromWindow(maceEntry({}), 'Caos Primordiale').saved)).toBe('Caos Primordiale');
    });

    it('campo svuotato o di soli spazi: nessun tipo personalizzato', () => {
        expect(savedType(saveFromWindow(maceEntry({ customDamageType: 'fire' }), '   ').saved)).toBeUndefined();
    });
});

describe('plurali e aggettivi scritti nel campo', () => {
    it.each([
        ['taglienti', 'slashing'], ['Sonico', 'sonic'], ['sonori', 'sonic'], ['sonici', 'sonic'], ['vitale', 'vitality'], ['vitali', 'vitality'],
        ['contundenti', 'bludgeoning'], ['spirituali', 'spirit'], ['sacro', 'holy'], ['Fisico', 'physical'],
    ])('«%s» si salva come %s', (typed, slug) => {
        expect(savedType(saveFromWindow(maceEntry({}), typed).saved)).toBe(slug);
    });

    it.each(['constructor', 'toString'])('«%s» non è un tipo: resta com’è', typed => {
        expect(savedType(saveFromWindow(maceEntry({}), typed).saved)).toBe(typed);
    });
});

describe('scheda salvata con la parola italiana, senza risalvare la finestra', () => {
    it.each(['tagliente', 'Tagliente', 'taglienti', ' TAGLIENTI '])('«%s»: carta e tiro uguali a quelli con slashing', stored => {
        const old = cardAndRoll(maceEntry({ customDamageType: stored }));
        expect(old.roll.damageType).toBe('slashing');
        expect(old).toEqual(cardAndRoll(maceEntry({ customDamageType: 'slashing' })));
    });

    it.each([['sonico', 'sonic'], ['vitale', 'vitality'], ['fuoco', 'fire']])('«%s»: il tiro riceve %s', (stored, slug) => {
        expect(cardAndRoll(maceEntry({ customDamageType: stored })).roll.damageType).toBe(slug);
    });

    it('un testo libero arriva al tiro com’è; di soli spazi vale il tipo dell’arma', () => {
        expect(cardAndRoll(maceEntry({ customDamageType: 'Caos Primordiale' })).roll.damageType).toBe('Caos Primordiale');
        expect(cardAndRoll(maceEntry({ customDamageType: '   ' })).roll.damageType).toBe('bludgeoning');
    });

    it('scomposizione del danno: il bonus manuale ha il tipo canonico, anche su un’arma a danno fisso', () => {
        const flat = getWeapons().find(w => /^\d+$/.test(w.damage))!;
        for (const weapon of [mace(), flat]) {
            const entry = (customDamageType: string) => ({ ...maceEntry({ customDamageType, bonusDamage: 1 }), id: weapon.id, name: weapon.name }) as EquippedItem;
            const bonusTypes = (stored: string) => calculateDamageBreakdown(rich(), weapon, false, entry(stored), []).modifier
                .filter(m => m.label === 'Custom Bonus').map(m => m.damageType);
            expect(bonusTypes('tagliente'), weapon.name).toEqual(['slashing']);
        }
    });

    it('Ira del drago rosso e «fuoco»: il bonus dell’Ira resta nel totale, come con fire', () => {
        const barbarian = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Barbarian')!.id, level: 3, classSpecializationId: 'instinct_dragon',
            barbarianInstinctChoice: { dragonType: 'red' }, activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0, instinctEmpowered: true },
        } as Character);
        const parts = (customDamageType: string) => getWeaponDamageParts(barbarian, mace(), false, { customization: { customDamageType } })!;
        expect(parts('fire').typedOther).toEqual([]);
        expect(parts('fuoco')).toEqual(parts('fire'));
    });

    it('in inglese la parola italiana salvata si legge «slashing» e si risalva canonica', () => {
        language = 'en';
        const { saved, shown } = saveFromWindow(maceEntry({ customDamageType: 'tagliente' }));
        expect(shown).toBe('slashing');
        expect(savedType(saved)).toBe('slashing');
    });
});

describe('andata e ritorno col suggerimento', () => {
    it('la parola mostrata per il tipo di ogni arma del catalogo torna allo stesso slug, nelle due lingue', () => {
        const types = [...new Set(getWeapons().map(w => w.damageType))];
        expect(types).toEqual(expect.arrayContaining(['bludgeoning', 'piercing', 'slashing']));
        for (const lang of ['it', 'en']) {
            for (const type of types) expect(customDamageTypeFromText(customDamageTypeText(type, lang)), `${lang} ${type}`).toBe(type);
        }
    });
});

describe('riaprire la finestra', () => {
    it('il tipo salvato si legge in italiano e, salvando senza toccare, resta slashing', () => {
        const { saved, shown } = saveFromWindow(maceEntry({ customDamageType: 'slashing' }));
        expect(shown).toBe('tagliente');
        expect(savedType(saved)).toBe('slashing');
    });

    it('in inglese si legge «slashing»', () => {
        language = 'en';
        expect(saveFromWindow(maceEntry({ customDamageType: 'slashing' })).shown).toBe('slashing');
    });

    it.each(['evil', 'holy', 'Caos Primordiale'])('«%s» salvato non cambia salvando senza toccare', stored => {
        expect(savedType(saveFromWindow(maceEntry({ customDamageType: stored })).saved)).toBe(stored);
    });
});

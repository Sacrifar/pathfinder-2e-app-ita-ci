// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { getWeapons } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getRageBlocker, getRageDamageBonus, getRageDamageType, startRaging } from '../../utils/barbarianRage';
import { getStrikeRows } from '../../utils/printStrikes';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getAvailableClassModals } from './ClassModalHost';
import { BarbarianModal } from './BarbarianModal';
import { RageToggle } from './RageToggle';

let root: Root;
let container: HTMLDivElement;
let sheet: Character;
beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.removeItem('pf2e-language');
    vi.unstubAllGlobals();
});

function dedicated(id: string, ability = true): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter({
        ...c, classId: getClassIdByName('Fighter')!, level: 6,
        feats: [
            { featId: 'barbarian-dedication', level: 2, source: 'class', choices: [id] },
            ...(ability ? [{ featId: 'instinct-ability', level: 6, source: 'class' as const }] : []),
        ],
        equipment: [{ id: getWeapons().find(w => w.name === 'Dagger')!.id, name: 'Dagger', bulk: 1, quantity: 1, wielded: { hands: 1 } }],
    });
}
const windows = (c: Character) => getAvailableClassModals(c).filter(m => m.key === 'barbarian');
async function open(c: Character) {
    sheet = c;
    const props = { character: c, onCharacterUpdate: (next: Character) => { sheet = recalculateCharacter(next); } };
    await act(async () => root.render(<LanguageProvider>
        <RageToggle {...props} />
        {windows(c).length === 1 && <BarbarianModal {...props} isOpen onClose={() => {}} />}
    </LanguageProvider>));
}
const fields = () => container.querySelectorAll<HTMLSelectElement>('.rage-instinct-field select');
const choose = async (value: string, index = 0) => {
    const field = fields()[index];
    expect(field).toBeTruthy();
    await act(async () => {
        field.value = value;
        field.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await open(sheet);
};
const strikes = () => getStrikeRows(sheet, { language: 'en' }).map(r => r.name);
const finish = () => Array.from(container.querySelectorAll('button')).find(b => b.textContent?.includes('Colpo risolto'));

it('B2 Animale conserva le armi fino alla scelta. Sotto livello la scelta rimane salvata', async () => {
    await open(startRaging(dedicated('animal')));
    expect.soft(strikes()).toEqual(['Fist', 'Dagger']);
    expect.soft(container.querySelector('.rage-animal-missing')?.textContent).toContain('Scegli un animale');
    expect(windows(sheet)).toHaveLength(1);
    await choose('bear');
    expect(strikes()).toEqual(['Fist', 'Jaws', 'Claw']);
    expect(container.querySelector('.rage-animal-missing')).toBeNull();
    await open({ ...sheet, level: 5 });
    expect(fields()).toHaveLength(0);
    expect(strikes()).toEqual(['Fist', 'Dagger']);
    await open({ ...sheet, level: 6 });
    expect(fields()[0].value).toBe('bear');
    expect(strikes()).toEqual(['Fist', 'Jaws', 'Claw']);
});

it('B2 Elementale aspetta il tipo, poi lo applica a Pugno e Pugnale', async () => {
    await open(startRaging(dedicated('elemental')));
    expect.soft(getRageDamageBonus(sheet)).toBe(2);
    await choose('air');
    expect(getRageDamageBonus(sheet)).toBe(2);
    await choose('slashing', 1);
    expect(getRageDamageType(sheet, 'piercing')).toBe('slashing');
    await choose('fire');
    expect(getRageDamageBonus(sheet)).toBe(4);
    expect(['piercing', 'bludgeoning'].map(t => getRageDamageType(sheet, t))).toEqual(['fire', 'fire']);
});

it('B3 Basic Fury senza Instinct Ability permette di confermare anche un mancato', async () => {
    const c = dedicated('fury', false);
    await open(startRaging(c));
    expect(finish()).toBeUndefined();
    await open({ ...sheet, feats: [...c.feats, { featId: 'basic-fury', level: 4, source: 'class', choices: ['furious-finish'] },
        { featId: 'furious-finish', level: 4, source: 'bonus' }] });
    expect(finish()?.textContent).toContain('+10');
    await act(async () => { finish()!.click(); });
    expect(sheet.activeRage).toBeUndefined();
    expect(sheet.conditions).toHaveLength(1);
    expect(getRageBlocker(sheet)).toBe('barbarian.rageFatigued');
});

it('R1 la Furia draconica si attiva da Azioni e usa il drago scelto', async () => {
    await open(startRaging(dedicated('dragon')));
    await choose('cinder');
    expect(getRageDamageBonus(sheet)).toBe(2);
    await act(async () => { container.querySelector<HTMLInputElement>('.rage-toggle input')!.click(); });
    expect(getRageDamageBonus(sheet)).toBe(4);
    expect(getRageDamageType(sheet, 'piercing')).toBe('fire');
});

it('solo la classe, anche seconda, ha le schede complete e le scelte di resistenza', async () => {
    const c = { ...dedicated('giant'), level: 15 };
    expect(windows({ ...c, level: 1 })).toHaveLength(0);
    await open(c);
    expect(container.querySelectorAll('.barbarian-tab')).toHaveLength(1);
    expect(container.textContent).toContain('−1 alla CA');
    expect(fields()).toHaveLength(0);
    const dual = { ...c, variantRules: { ...c.variantRules, dualClass: true }, secondaryClassId: getClassIdByName('Barbarian')!,
        secondaryClassSpecializationId: 'instinct_giant' };
    expect(windows(dual).map(w => w.secondClass)).toEqual([true]);
    await open(dual);
    expect(container.querySelectorAll('.barbarian-tab')).toHaveLength(4);
});

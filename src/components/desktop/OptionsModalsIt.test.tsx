import type React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { classes, getArmor, getShields, getWeapons } from '../../data';
import { getClassFeatureByName } from '../../data/classFeatures';
import { applyHeavyConstruction } from '../../utils/inventorArmor';
import { LanguageProvider } from '../../hooks/useLanguage';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { getEnhancedArmorName } from '../../utils/armorName';
import { ARMOR_FUNDAMENTAL_RUNES } from '../../data/armorRunes';
import { ArmorOptionsModal } from './ArmorOptionsModal';
import { ShieldOptionsModal } from './ShieldOptionsModal';
import { WeaponOptionsModal } from './WeaponOptionsModal';

/* QA E1-7, finestre delle opzioni in italiano: il materiale «Freddo», il nome inglese nel campo «Nome personalizzato»,
 * le due voci «Nessuno» e «Standard (…)» con lo stesso valore, e «Runa» dentro il nome composto di un'armatura. */

let root: FakeRoot | null = null;
beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined, removeItem: () => undefined });
    vi.stubGlobal('window', {
        event: undefined, addEventListener: () => undefined, removeEventListener: () => undefined, dispatchEvent: () => true, HTMLIFrameElement: class {},
        history: { state: null, pushState: () => undefined, back: () => undefined },
    });
});
afterEach(async () => {
    root?.unmount();
    root = null;
    await new Promise(resolve => setTimeout(resolve, 5));
    vi.unstubAllGlobals();
});

const noop = () => {};
const rich = () => ({ ...createEmptyCharacter(), currency: { pp: 100, gp: 0, sp: 0, cp: 0 } }) as Character;
const mount = (element: React.ReactElement) => {
    const r = mountFake();
    root = r;
    r.render(<LanguageProvider>{element}</LanguageProvider>);
    return r;
};
const textOf = (n: FakeNode): string => (n.childNodes.length === 0 ? n.textContent ?? '' : n.childNodes.map(textOf).join(''));
const options = (r: FakeRoot, select: FakeNode) => {
    const out: Array<{ value: string; text: string }> = [];
    const walk = (n: FakeNode) => { if (n.nodeName.toLowerCase() === 'option') out.push({ value: String(r.props(n).value), text: textOf(n) }); n.childNodes.forEach(walk); };
    walk(select);
    return out;
};
const materialSelect = (r: FakeRoot) => r.find('select').find(s => options(r, s).some(o => o.value === 'coldIron'))!;
const placeholders = (r: FakeRoot) => r.find('input').map(i => String(r.props(i).placeholder ?? ''));
const equipped = (item: { id: string; name: string; bulk: number | string }) => ({ id: item.id, instanceId: 'a', name: item.name, bulk: item.bulk, invested: false, worn: false }) as never;

const cases = [
    {
        label: 'armatura', item: () => getArmor().find(a => a.name === 'Chain Mail')!,
        open: () => { const armor = getArmor().find(a => a.name === 'Chain Mail')!; return <ArmorOptionsModal character={rich()} armor={armor} equippedArmor={equipped(armor)} onClose={noop} onSave={noop} onBuyRunes={noop} />; },
    },
    {
        label: 'scudo', item: () => getShields().find(s => s.name === 'Steel Shield')!,
        open: () => { const shield = getShields().find(s => s.name === 'Steel Shield')!; return <ShieldOptionsModal character={rich()} shield={shield} equippedShield={equipped(shield)} onClose={noop} onSave={noop} onBuyRunes={noop} />; },
    },
    {
        label: 'arma', item: () => getWeapons().find(w => w.name === 'Longsword')!,
        open: () => { const weapon = getWeapons().find(w => w.name === 'Longsword')!; return <WeaponOptionsModal character={rich()} weapon={weapon} equippedWeapon={equipped(weapon)} onClose={noop} onSave={noop} onBuyRunes={noop} />; },
    },
];

describe.each(cases)('opzioni in italiano: $label', ({ item, open }) => {
    it('tra i materiali c’è «Ferro Freddo», non «Freddo»', () => {
        const r = mount(open());
        const coldIron = options(r, materialSelect(r)).find(o => o.value === 'coldIron')!;
        expect(coldIron.text.startsWith('Ferro Freddo (')).toBe(true);
    });

    it('nessun materiale è una voce sola: un solo «nessuno», e ogni valore compare una volta', () => {
        const r = mount(open());
        const values = options(r, materialSelect(r)).map(o => o.value);
        expect(values.filter(v => v === 'none')).toHaveLength(1);
        expect(new Set(values).size).toBe(values.length);
    });

    it('il campo «Nome personalizzato» suggerisce il nome italiano', () => {
        const data = item();
        expect(data.nameIt).toBeTruthy();
        expect(data.nameIt).not.toBe(data.name);
        const r = mount(open());
        expect(placeholders(r)).toContain(data.nameIt);
        expect(placeholders(r)).not.toContain(data.name);
    });
});

describe('QA n260: riquadro delle statistiche dello scudo', () => {
    it('la durezza è etichettata «Durezza», non «Sovrascrivi durezza»', () => {
        const r = mount(cases.find(c => c.label === 'scudo')!.open());
        const labels = r.find('span').filter(s => r.props(s).className === 'stat-label').map(textOf);
        expect(labels).toContain('Durezza:');
        expect(labels.join(' ')).not.toContain('Sovrascrivi');
    });

    it('il titolo del riquadro non ripete «PF attuali»', () => {
        const r = mount(cases.find(c => c.label === 'scudo')!.open());
        expect(textOf(r.find('h3')[0])).toBe('Statistiche attuali');
    });
});

describe('QA n260: Volume nelle opzioni dell’armatura', () => {
    const bulkShown = (r: FakeRoot) => textOf(r.find('dd')[r.find('dt').findIndex(dt => textOf(dt) === 'Volume')]);

    it('è quello della voce (come zaino, dettaglio e stampa), non quello di catalogo', () => {
        const armor = getArmor().find(a => a.name === 'Chain Mail')!;
        expect(armor.bulk).toBe(2);
        const entry = { id: armor.id, instanceId: 'a', name: armor.name, bulk: 0.1, worn: true, customization: { bulkOverride: 0.1 } } as never;
        const wearer = { ...rich(), equippedArmor: armor.id, equipment: [entry] } as Character;
        const r = mount(<ArmorOptionsModal character={wearer} armor={armor} equippedArmor={entry} onClose={noop} onSave={noop} onBuyRunes={noop} />);
        expect(bulkShown(r)).toBe('L');
    });

    it('con Costruzione Pesante resta quello che conta il totale (3)', () => {
        const suit = getArmor().find(a => a.name === 'Power Suit')!;
        const entry = { id: suit.id, instanceId: 'a', name: suit.name, bulk: suit.bulk, worn: true } as never;
        const inventor = {
            ...rich(), classId: classes.find(k => k.name === 'Inventor')!.id, level: 8, classSpecializationId: getClassFeatureByName('Armor Innovation')!.id,
            inventorModifications: [{ name: 'Heavy Construction', level: 7 }], equippedArmor: suit.id, equipment: [entry],
        } as Character;
        const effective = applyHeavyConstruction(inventor, suit)!;
        expect(effective.bulk).toBe(3);
        const r = mount(<ArmorOptionsModal character={inventor} armor={effective} equippedArmor={entry} onClose={noop} onSave={noop} onBuyRunes={noop} />);
        expect(bulkShown(r)).toBe('3');
    });
});

describe('nome composto dell’armatura con la runa resiliente', () => {
    it.each(ARMOR_FUNDAMENTAL_RUNES.resilient)('$name: niente «Rune» o «Runa» nel nome', rune => {
        for (const language of ['en', 'it'] as const) {
            const name = getEnhancedArmorName('Cotta', { resilientRune: rune.value as 1 }, undefined, { language });
            expect(name).not.toMatch(/\bRun[ae]\b/i);
            expect(language === 'it' ? name.startsWith('Cotta Resiliente') : name.endsWith(' Cotta')).toBe(true);
            expect(name.toLowerCase()).toContain('resil');
        }
    });

    it('in italiano: «Cotta di Maglia Lunare Resiliente Superiore»', () => {
        expect(getEnhancedArmorName('Cotta di Maglia Lunare', { resilientRune: 2 }, undefined, { language: 'it' })).toBe('Cotta di Maglia Lunare Resiliente Superiore');
    });
});

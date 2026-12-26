// @vitest-environment happy-dom
import { _resetSafeStorageForTests, retryCustomSaves } from '../../utils/safeStorage';
import { act, useState, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { it as labels } from '../../i18n/it';
import { en } from '../../i18n/en';
import type { CustomEffect } from '../../types/customPack';
import { createEmptyCharacter } from '../../types/character';
import { CustomPackModal } from './CustomPackModal';
import { CUSTOM_GEAR_STORAGE_KEY, getCustomGear, sanitizeCustomWeapon, upsertCustomGear, resetCustomGearCache } from '../../utils/customGear';
import { CUSTOM_PETS_STORAGE_KEY, getCustomPets, resetCustomPetsCache, sanitizeCustomAnimalCompanion, upsertCustomPet } from '../../utils/customPets';
import { CUSTOM_PACK_STORAGE_KEY, getCustomPack, resetCustomPackCache, upsertCustomDefinition, sanitizeCustomFeat } from '../../utils/customPack';
import { CustomAncestryEditor } from './CustomAncestryEditor';
import { CustomClassEditor } from './CustomClassEditor';
import { CustomPetEditor } from './CustomPetEditor';
import { CustomEffectEditor } from './CustomEffectEditor';
import { CustomGearModal } from './CustomGearModal';
import { CustomItemModal } from './CustomItemModal';

let root: Root;
const reset = () => {
    _resetSafeStorageForTests();
    localStorage.clear();
    resetCustomPackCache();
    resetCustomGearCache();
    resetCustomPetsCache();
};
beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    reset();
    root = createRoot(document.body.appendChild(document.createElement('div')));
});

afterEach(() => {
    act(() => root.unmount());
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    reset();
    vi.restoreAllMocks();
});
function mount(element: ReactElement, language = 'it') {
    localStorage.setItem('pf2e-language', language);
    act(() => root.render(<LanguageProvider>{element}</LanguageProvider>));
}
const find = <T extends HTMLElement = HTMLInputElement,>(selector: string) => document.querySelector<T>(selector)!;
const field = (label: string) => find('[aria-label="' + label + '"]');
const primary = () => find<HTMLButtonElement>('button.btn-primary');
const click = (button: HTMLElement) => act(() => button.click());
function change(input: HTMLInputElement, value: string) {
    act(() => {
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value')!.set!.call(input, value);
        input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    });
}
function type(input: HTMLInputElement, value: string) {
    act(() => input.focus());
    change(input, '');
    for (const key of value) change(input, input.value + key);
}
function Effects() {
    const [effects, set] = useState<CustomEffect[]>([
        { kind: 'bonus', target: 'attack', bonusType: 'status', value: 1 },
        { kind: 'extra-damage', diceNumber: 1, die: 6, damageType: 'fire' },
    ]);
    return <><CustomEffectEditor effects={effects} onChange={set} /><output>{JSON.stringify(effects)}</output></>;
}
const values = () => JSON.parse(find('output').textContent!);

it('Dal livello accetta 12 e omette 1 dopo il blur', () => {
    mount(<Effects />);
    const level = field('Dal livello');
    type(level, '12');
    expect(values()[0].minLevel).toBe(12);
    type(level, '1');
    expect(level.value).toBe('1');
    act(() => level.blur());
    expect(level.value).toBe('');
    expect(values()[0]).not.toHaveProperty('minLevel');
});
it.each([0, 1])('due tratti nel campo arma %i', index => {
    mount(<Effects />);
    const traits = document.querySelectorAll<HTMLInputElement>(`[aria-label="Tratti dell'arma"]`)[index];
    type(traits, 'agile, finesse');
    expect(values()[index].weaponTraits).toEqual(['agile', 'finesse']);
});
it.each([['en', '30', 30], ['en', '100', 100], ['it', '1,5', 5], ['it', '30', 100]] as const)('gittata %s %s salvata in piedi', (lang, typed, feet) => {
    const t = lang === 'it' ? labels : en;
    const saved = vi.fn();
    mount(<CustomGearModal kind="weapons" onClose={vi.fn()} onSaved={saved} />, lang);
    type(field(t['customPackUi.name']), 'Arco');
    change(field(t['customItemUi.rangeType']), 'ranged');
    const range = field(t['customItem.range']);
    type(range, typed);
    expect(range.value).toBe(typed);
    click(primary());
    expect(saved.mock.calls[0][0].range).toBe(feet);
});
it('prezzo con virgola, campo svuotato e penalità negativa', () => {
    const saved = vi.fn();
    mount(<CustomGearModal kind="armors" onClose={vi.fn()} onSaved={saved} />);
    type(field('Nome'), 'Maglia');
    const price = field(labels['browse.price']);
    type(price, '');
    expect(price.value).toBe('');
    type(price, '12,5');
    type(field(labels['ui.checkPenalty']), '-2');
    type(field(labels['ui.speedPenalty']), '-1,5');
    click(primary());
    expect(saved.mock.calls[0][0]).toMatchObject({ priceGp: 12.5, checkPenalty: -2, speedPenalty: -5 });
});
it('privilegio vuoto ignorabile, con descrizione serve un nome', () => {
    mount(<CustomClassEditor onChanged={vi.fn()} />);
    click(primary());
    type(field('Nome'), 'Classe');
    click([...document.querySelectorAll('button')].find(b => b.textContent?.includes(labels['customOriginUi.addFeature']))!);
    expect(primary().disabled).toBe(false);
    type(field(labels['customPackUi.description'] + ' 1'), 'A');
    expect(primary().disabled).toBe(true);
    expect(find('[role=alert]').textContent).toMatch(/nome/i);
    type(field('Nome 1'), 'B');
    expect(primary().disabled).toBe(false);
});
it('attacco con dado modificato richiede nome', () => {
    mount(<CustomPetEditor />);
    click(primary());
    type(field('Nome'), 'Lupo');
    expect(primary().disabled).toBe(false);
    change(field(labels['customPetUi.attack'] + ' 1 Dado'), 'd8');
    expect(primary().disabled).toBe(true);
    expect(find('[role=alert]').textContent).toMatch(/nome/i);
    type(field(labels['customPetUi.attack'] + ' 1 Nome'), 'Morso');
    expect(primary().disabled).toBe(false);
});
it('oggetto con effetto senza valore blocca il salvataggio fino alla correzione', () => {
    const save = vi.fn();
    mount(<CustomItemModal onClose={vi.fn()} onSave={save} />);
    type(find('#custom-item-name'), 'Anello');
    click(find('.cpm-add-effect button'));
    const value = field(labels['customEffect.value']);
    type(value, '');
    click(primary());
    expect(save).not.toHaveBeenCalled();
    expect(primary().disabled).toBe(true);
    expect(document.body.textContent).toContain(labels['customPackUi.valueRequired']);
    type(value, '-2');
    click(primary());
    expect(save.mock.calls[0][0].effects[0].value).toBe(-2);
});

const def = { id: 'custom:uno', name: 'Uno' };
const addWeapon = () => upsertCustomGear('weapons', sanitizeCustomWeapon(def)!);
const addPet = () => upsertCustomPet('animalCompanions', sanitizeCustomAnimalCompanion(def)!);
const addFeat = () => upsertCustomDefinition('feats', sanitizeCustomFeat(def)!);
const removePack = () => click(find('.cpm-footer .danger'));

it('Rimuovi pacchetto conta e toglie anche armi e compagni, senza toccare le schede', () => {
    localStorage.setItem('pf2e-characters', 'invariato');
    addFeat();
    addPet();
    addWeapon();
    mount(<CustomPackModal onClose={vi.fn()} />);
    const ask = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true);
    removePack();
    expect(getCustomGear().weapons).toHaveLength(1);
    expect(getCustomPets().animalCompanions).toHaveLength(1);
    removePack();
    expect(getCustomPack().feats).toHaveLength(0);
    expect(getCustomGear().weapons).toHaveLength(0);
    expect(getCustomPets().animalCompanions).toHaveLength(0);
    expect(localStorage.getItem('pf2e-characters')).toBe('invariato');
    for (const label of ['Talenti', 'Armi', 'Compagni animali']) expect(ask.mock.calls[0][0]).toContain(label + ' (1)');
    expect(ask.mock.calls[0][0]).toMatch(/esport/i);
});

it.each([[CUSTOM_PACK_STORAGE_KEY, addFeat], [CUSTOM_GEAR_STORAGE_KEY, addWeapon], [CUSTOM_PETS_STORAGE_KEY, addPet]] as const)(
    'avvisa e conserva i byte originali prima di salvare %s', (key, write) => {
        localStorage.setItem(key, '{rotto');
        resetCustomPackCache();
        mount(<CustomPackModal onClose={vi.fn()} />);
        expect(document.body.textContent).toMatch(/illeggibile/i);
        act(write);
        expect(Object.keys(localStorage).some(k => k.startsWith('pf2e-damaged:') && localStorage.getItem(k) === '{rotto')).toBe(true);
        expect(localStorage.getItem(key)).toContain('custom:uno');
    });
it('se la copia fallisce conserva il pacchetto', () => {
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, '[]');
    resetCustomPackCache();
    const storage = localStorage;
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => storage.getItem(key),
        setItem: (key: string, value: string) => {
            if (key.startsWith('pf2e-damaged:')) throw new Error('full');
            storage.setItem(key, value);
        },
    });
    addFeat();
    expect(localStorage.getItem(CUSTOM_PACK_STORAGE_KEY)).toBe('[]');
});
it('seconda scheda aggiunge un talento mentre la prima modifica il pacchetto', () => {
    addFeat();
    const other = { ...getCustomPack(), feats: [...getCustomPack().feats, { ...getCustomPack().feats[0], id: 'custom:due' }] };
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, JSON.stringify(other));
    upsertCustomDefinition('feats', sanitizeCustomFeat({ ...def, name: 'Nuovo' })!);
    expect(JSON.parse(localStorage.getItem(CUSTOM_PACK_STORAGE_KEY)!).feats).toEqual(expect.arrayContaining([
        expect.objectContaining({ name: 'Nuovo' }), expect.objectContaining({ id: 'custom:due' }),
    ]));
});
it('la conferma non cancella le modifiche successive di un’altra scheda', () => {
    addFeat();
    mount(<CustomPackModal onClose={vi.fn()} />);
    vi.spyOn(window, 'confirm').mockImplementation(() => {
        localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, '{"feats":[{"id":"custom:due","name":"Due"}]}');
        return true;
    });
    removePack();
    expect(localStorage.getItem(CUSTOM_PACK_STORAGE_KEY)).toContain('custom:due');
});

it('riprova non sovrascrive una modifica concorrente allo stesso id', () => {
    addFeat();
    const other = JSON.stringify({ feats: [{ ...def, name: 'Altra scheda' }] });
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, other);
    upsertCustomDefinition('feats', sanitizeCustomFeat({ ...def, name: 'Qui' })!);
    retryCustomSaves();
    expect(localStorage.getItem(CUSTOM_PACK_STORAGE_KEY)).toBe(other);
    expect(getCustomPack().feats[0].name).toBe('Qui');
});
it('attivazione con innesco richiede nome', () => {
    mount(<CustomItemModal onClose={vi.fn()} onSave={vi.fn()} />);
    type(find('#custom-item-name'), 'Anello');
    click([...document.querySelectorAll('button')].find(b => b.textContent?.includes(labels['customItem.addActivation']))!);
    type(field(labels['customItem.trigger']), 'A');
    expect(primary().disabled).toBe(true);
    type(field(labels['customItem.activationName']), 'B');
    expect(primary().disabled).toBe(false);
});

it('rimuove solo la scelta mancante indicata nella scheda', () => {
    const character = { ...createEmptyCharacter(), ancestryId: 'custom:stirpe', classId: 'custom:classe',
        backgroundId: 'custom:origine', feats: [{ featId: 'custom:talento', source: 'general' as const, level: 1 }] };
    const update = vi.fn();
    mount(<CustomPackModal onClose={vi.fn()} character={character} onCharacterUpdate={update} />);
    const actions = document.querySelectorAll<HTMLButtonElement>('[data-testid="missing-choice"] button');
    expect(actions).toHaveLength(4);
    click(actions[0]);
    expect(update.mock.calls[0][0]).toMatchObject({ ancestryId: '', classId: 'custom:classe', backgroundId: 'custom:origine' });
});
it('valore numerico obbligatorio svuotato non diventa zero', () => {
    mount(<CustomItemModal onClose={vi.fn()} onSave={vi.fn()} />);
    type(find('#custom-item-name'), 'Anello');
    change(find('.cpm-add-effect select'), 'ability-modifier');
    click(find('.cpm-add-effect button'));
    const number = field(labels['customPackUi.valueNumber']);
    type(number, '');
    act(() => number.blur());
    expect(number.value).toBe('');
    expect(primary().disabled).toBe(true);
    type(number, '0');
    expect(primary().disabled).toBe(false);
});

for (const language of ['it', 'en'] as const) {
    const t = language === 'it' ? labels : en;
    const distance = language === 'it' ? '1,5' : '5';
    it.each(['armors', 'shields'] as const)(language + ' penalità di velocità %s', kind => {
        const saved = vi.fn();
        mount(<CustomGearModal kind={kind} onClose={vi.fn()} onSaved={saved} />, language);
        type(field(t['customPackUi.name']), 'Test');
        type(field(t['ui.speedPenalty']), '-' + distance);
        click(primary());
        expect(saved.mock.calls[0][0].speedPenalty).toBe(-5);
    });
    it(language + ' velocità della stirpe', () => {
        mount(<CustomAncestryEditor onChanged={vi.fn()} />, language);
        click(primary());
        type(field(t['customPackUi.name']), 'Test');
        type(field(t['customOriginUi.speed']), language === 'it' ? '10,5' : '35');
        click(primary());
        expect(getCustomPack().ancestries?.[0].speed).toBe(35);
    });
    it(language + ' sensi e velocità di oggetti ed effetti', () => {
        const saved = vi.fn();
        mount(<CustomItemModal onClose={vi.fn()} onSave={saved} />, language);
        type(find('#custom-item-name'), 'Test');
        const add = () => click([...document.querySelectorAll('button')].find(b => b.textContent?.includes(t['customItem.addModifier']))!);
        add();
        change(field(t['customItem.modifierKind']), 'sense');
        change(field(t['customItem.senseLabel']), 'scent');
        type(field(t['customItem.range']), distance);
        add();
        change(document.querySelectorAll<HTMLInputElement>('[aria-label="' + t['customItem.modifierKind'] + '"]')[1], 'speed');
        type(field(t['customItem.speedFeet']), distance);
        for (const kind of ['sense', 'speed']) {
            change(find('.cpm-add-effect select'), kind);
            click(find('.cpm-add-effect button'));
        }
        const effects = '[data-testid="custom-item-effects"] ';
        type(find(effects + '[aria-label="' + t['customPackUi.range'] + '"]'), distance);
        type(find(effects + '[aria-label="' + t['customEffect.speedValue'] + '"]'), distance);
        click(primary());
        const form = saved.mock.calls[0][0];
        expect(form.modifiers).toMatchObject([{ range: 5 }, { value: 5 }]);
        expect(form.effects).toMatchObject([{ range: 5 }, { value: 5 }]);
    });
}

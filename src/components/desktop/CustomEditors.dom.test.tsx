// @vitest-environment happy-dom
import { _resetSafeStorageForTests, retryCustomSaves } from '../../utils/safeStorage';
import { act, useState, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { it as labels } from '../../i18n/it';
import { en } from '../../i18n/en';
import { customSenseId } from '../../utils/customTerms';
import { createCustomEquippedItem, customItemToFormValues } from '../../utils/customItems';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import type { CustomEffect } from '../../types/customPack';
import { createEmptyCharacter } from '../../types/character';
import { CustomPackModal } from './CustomPackModal';
import { CUSTOM_GEAR_STORAGE_KEY, getCustomGear, sanitizeCustomWeapon, upsertCustomGear, resetCustomGearCache } from '../../utils/customGear';
import { CUSTOM_PETS_STORAGE_KEY, getCustomPets, resetCustomPetsCache, sanitizeCustomAnimalCompanion, upsertCustomPet } from '../../utils/customPets';
import { CUSTOM_PACK_STORAGE_KEY, exportCustomPackJson, getCustomPack, resetCustomPackCache, upsertCustomDefinition, sanitizeCustomFeat } from '../../utils/customPack';
import { CustomAncestryEditor } from './CustomAncestryEditor';
import { CustomClassEditor } from './CustomClassEditor';
import { CustomSpellEditor } from './CustomSpellEditor';
import { CustomMaterialEditor } from './CustomMaterialEditor';
import { getContentNameIt, getSpells, getWeapons } from '../../data';
import { WeaponOptionsModal } from './WeaponOptionsModal';
import { loadContentTranslations } from '../../data/i18n';
import { CustomPetEditor } from './CustomPetEditor';
import { EidolonOptions } from './EidolonOptions';
import { createEidolon } from '../../data/pets';
import { isEidolonPet } from '../../utils/petStats';
import { CustomEffectEditor } from './CustomEffectEditor';
import { CustomGearModal } from './CustomGearModal';
import { CustomItemModal } from './CustomItemModal';
import { StorageErrorNotice } from '../common/StorageErrorNotice';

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

it.each([['it', 'Modificatore di Forza'], ['en', 'Strength modifier']])('limite Forza nel campo e nella libreria %s', (lang, label) => {
    localStorage.setItem(CUSTOM_GEAR_STORAGE_KEY, JSON.stringify({ armors: [{ id: 'custom:plate', name: 'Plate', strength: 30 }] }));
    resetCustomGearCache();
    const armor = getCustomGear().armors[0];
    expect.soft(armor.strength).toBe(7);
    mount(<CustomGearModal kind="armors" initial={armor} onSaved={vi.fn()} onClose={vi.fn()} />, lang);
    const input = field(label);
    expect(input.max).toBe('7');
    type(input, '30');
    act(() => input.blur());
    expect(input.value).toBe('7');
});

it.each([['it', 'Volte selezionabile'], ['en', 'Times selectable']])('limite ripetizioni, zero illimitato %s', (lang, label) => {
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, JSON.stringify({ feats: [{ ...def, timesTakable: 9999 }] }));
    resetCustomPackCache();
    expect.soft(getCustomPack().feats[0].timesTakable).toBe(20);
    mount(<CustomPackModal onClose={vi.fn()} />, lang);
    click(primary());
    const input = field(label);
    expect(input.max).toBe('20');
    type(input, '9999');
    act(() => input.blur());
    expect(input.value).toBe('20');
    type(input, '0');
    act(() => input.blur());
    expect(input.value).toBe('0');
});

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
const button = (text: string) => [...document.querySelectorAll('button')].find(b => b.textContent?.includes(text))!;
const notify = (key: string) => act(() => { window.dispatchEvent(new StorageEvent('storage', { key })); });

it('offre la condizione sulle cinque voci situazionali e ne spiega il comportamento', () => {
    const condition = 'di notte';
    mount(<CustomEffectEditor effects={[
        { kind: 'speed', move: 'swim', value: 10, condition }, { kind: 'sense', sense: 'darkvision', condition },
        { kind: 'resistance', damageType: 'fire', value: 5, condition }, { kind: 'weakness', damageType: 'cold', value: 2, condition },
        { kind: 'immunity', immunityType: 'poison', condition },
    ]} onChange={vi.fn()} />);
    expect(document.querySelectorAll('[aria-label="' + labels['customEffect.condition'] + '"]')).toHaveLength(5);
    expect(find('.form-hint').textContent).toContain('calcoli automatici');
});
it('sui bonus offre la condizione solo per le statistiche con spunta e consente di rimuovere quella salvata', () => {
    mount(<Effects />);
    const target = field(labels['customPackUi.target']);
    const condition = () => find('[data-kind="bonus"]').querySelector('input[aria-label="' + labels['customEffect.condition'] + '"]');
    for (const key of ['skill', 'save', 'perception', 'initiative', 'ac', 'attack', 'damage', 'spell-attack']) {
        change(target, key);
        expect(condition(), key).toBeTruthy();
    }
    type(condition() as HTMLInputElement, 'contro i draghi');
    for (const key of ['max-hp', 'ability', 'speed', 'spell-dc']) {
        change(target, key);
        expect(condition(), key).toBeNull();
        expect(find('[role=alert]').textContent).toMatch(/non si applica.*contro i draghi/i);
    }
    click(find('[role=alert] button'));
    expect(values()[0]).not.toHaveProperty('condition');
});

it('compagno, velocità in metri e CAR negativa salvate e rilette', () => {
    mount(<CustomPetEditor />);
    click(primary());
    type(field('Nome'), 'Lupo');
    type(field(labels['customPetUi.attributes'] + ' ' + labels['stats.cha']), '-2');
    type(field(labels['customPetUi.speed.land']), '15');
    type(field(labels['customPetUi.speed.swim']), '1,5');
    click(primary());
    expect(getCustomPets().animalCompanions[0]).toMatchObject({ attributes: { cha: -2 }, speed: { land: 50, swim: 5 } });
    click(button(labels['customPackUi.edit']));
    expect(field(labels['customPetUi.speed.land']).value).toBe('15');
});

it('bonus di velocità in metri, compresa la penalità, con anteprima in metri', () => {
    mount(<CustomGearModal kind="armors" onClose={vi.fn()} onSaved={vi.fn()} />);
    type(field('Nome'), 'Maglia');
    click(find('.cpm-add-effect button'));
    change(field(labels['customPackUi.target']), 'speed');
    type(field(labels['customEffect.value']), '-1,5');
    expect(find('.cpm-preview li').textContent).toContain('-1,5 m');
    type(field(labels['customEffect.value']), '@actor.level');
    expect(find('.cpm-preview li').textContent).toContain('@actor.level');
});

const own = 'Eco  di Luna';
function warning(name = own) {
    expect(primary().disabled).toBe(false);
    const text = [...document.querySelectorAll('[role=status]')].map(e => e.textContent).join(' ');
    expect(text).toContain(name);
    expect(text).toMatch(/testo.*senza effetti automatici.*battitura/i);
}

it.each(['item', 'feat', 'spell', 'material'])('tratti di %s, avviso e rilettura senza alterare il testo', kind => {
    const saved = vi.fn();
    if (kind === 'item') {
        mount(<CustomItemModal onClose={vi.fn()} onSave={saved} />);
        type(find('#custom-item-name'), 'Test');
    } else {
        mount(kind === 'feat' ? <CustomPackModal onClose={vi.fn()} /> : kind === 'material' ? <CustomMaterialEditor /> : <CustomSpellEditor />);
        click(primary());
        type(field('Nome'), 'Test');
    }
    const traits = kind === 'item' ? find('#custom-item-traits') : field(labels['customPackUi.traits']);
    type(traits, 'Fuoco, ' + own);
    warning();
    type(traits, 'Fuoco, COLD');
    expect(document.querySelector('[role=status]')).toBeNull();
    type(traits, 'Fuoco, COLD, ' + own);
    click(primary());
    resetCustomPackCache();
    const stored = kind === 'item' ? createCustomEquippedItem(saved.mock.calls[0][0]).custom
        : getCustomPack()[kind === 'feat' ? 'feats' : kind === 'material' ? 'materials' : 'spells']?.[0];
    expect(stored?.traits).toEqual(['fire', 'cold', own]);
});

it('riapre e risalva un talento preesistente con un tratto proprio', () => {
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, JSON.stringify({ feats: [{ ...def, traits: [own, 'agile-5'] }] }));
    mount(<CustomPackModal onClose={vi.fn()} />);
    click(button(labels['customPackUi.edit']));
    warning();
    warning('agile-5');
    type(field('Nome'), 'Due');
    click(primary());
    resetCustomPackCache();
    expect(getCustomPack().feats[0]).toMatchObject({ name: 'Due', traits: [own, 'agile-5'] });
});

it('attivazione con tratto proprio in inglese, anche riaprendo l’oggetto', () => {
    const save = vi.fn();
    const longName = 'Voce degli Spiriti della Luna Nuova';
    mount(<CustomItemModal onClose={vi.fn()} onSave={save} />, 'en');
    type(find('#custom-item-name'), 'Ring');
    click(button(en['customItem.addActivation']));
    type(field(en['customItem.activationName']), 'Glow');
    type(field(en['ui.traits']), 'Fuoco, ' + longName);
    expect(primary().disabled).toBe(false);
    expect(find('[role=status]').textContent).toContain(longName);
    expect(find('[role=status]').textContent).toMatch(/text.*without automatic effects.*typos/i);
    click(primary());
    const item = createCustomEquippedItem(save.mock.calls[0][0]);
    mount(<CustomItemModal key="edit" initialValues={customItemToFormValues(item)} onClose={vi.fn()} onSave={save} />, 'en');
    expect(field(en['ui.traits']).value).toBe('fire, ' + longName);
    click(primary());
    expect(save).toHaveBeenCalledTimes(2);
});

it('compagno con tratto proprio sul morso e senso libero', () => {
    mount(<CustomPetEditor />);
    click(primary());
    type(field('Nome'), 'Lupo');
    type(field(labels['customPetUi.attack'] + ' 1 Nome'), 'Morso');
    type(field(labels['customPetUi.attack'] + ' 1 ' + labels['customPackUi.traits']), 'Accurata, ' + own);
    warning();
    type(field(labels['customPetUi.senses']), 'Percezione Stellare');
    warning('Percezione Stellare');
    click(primary());
    resetCustomPetsCache();
    expect(getCustomPets().animalCompanions[0]).toMatchObject({ attacks: [{ traits: ['finesse', own] }], senses: 'Percezione Stellare' });
});

it('classe, filtro dei talenti con tratto proprio', () => {
    mount(<CustomClassEditor onChanged={vi.fn()} />);
    click(primary());
    type(field('Nome'), 'Prova');
    type(field(labels['customOriginUi.additionalFeatTraits']), 'Fuoco, ' + own);
    warning();
    click(primary());
    resetCustomPackCache();
    expect(getCustomPack().classes?.[0].additionalFeatTraits).toEqual(['fire', own]);
});

it('anteprima del talento con filtro misto, avviso e grafia delle voci salvate', () => {
    mount(<CustomPackModal onClose={vi.fn()} />);
    click(primary());
    type(field('Nome'), 'Prova');
    click(find('.cpm-add-effect button'));
    change(field(labels['customPackUi.target']), 'damage');
    type(field(labels['customEffect.weaponTraits']), 'Accurata, agile-5');
    warning('agile-5');
    expect(find('.cpm-preview li').textContent).toContain('Accurata, agile-5');
    click(primary());
    click(button(labels['customPackUi.edit']));
    expect(field(labels['customEffect.weaponTraits']).value).toBe('finesse, agile-5');
    warning('agile-5');
});

it('stirpe, lingue riconosciute in entrambe le lingue', () => {
    mount(<CustomAncestryEditor onChanged={vi.fn()} />);
    click(primary());
    type(field('Nome'), 'Prova');
    const languages = field(labels['customOriginUi.languages']);
    type(languages, 'Comune, ELVEN, ' + own);
    warning();
    click(primary());
    resetCustomPackCache();
    const ancestry = getCustomPack().ancestries![0];
    expect(ancestry.languages).toEqual(['Common', 'Elven', own]);
    expect(recalculateCharacter({ ...createEmptyCharacter(), ancestryId: ancestry.id }).languages).toContain(own);
});

it('Opzioni arma, avviso anche dopo Aggiungi e salvataggio del testo', () => {
    const weapon = getWeapons().find(w => w.name === 'Mace')!;
    const save = vi.fn();
    mount(<WeaponOptionsModal character={createEmptyCharacter()} weapon={weapon}
        equippedWeapon={{ id: weapon.id, name: weapon.name, bulk: weapon.bulk }} onClose={vi.fn()} onSave={save} onBuyRunes={vi.fn()} />);
    const input = field(labels['weaponOptions.additionalTraits']);
    type(input, 'agile-5');
    click(input.parentElement!.querySelector('button')!);
    expect(document.querySelector('[role=status]')?.textContent).toContain('agile-5');
    click(find('.modal-actions .give-btn'));
    expect(save.mock.calls[0][0].customization.extraTraits).toEqual(['agile-5']);
});

it.each(['weapons', 'armors', 'shields'] as const)('%s accetta tratti propri e distingue parametri validi e anomali', kind => {
    const save = vi.fn();
    mount(<CustomGearModal kind={kind} onClose={vi.fn()} onSaved={save} />);
    type(field('Nome'), 'Lama');
    const traits = field(labels['customPackUi.traits']);
    type(traits, 'Agile, Accurata, A due mani d8, versatile T, thrown-20, reach 10, reach-10');
    expect(document.querySelector('[role=status]')).toBeNull();
    type(traits, traits.value + ', agile-5, ' + own);
    warning('agile-5');
    warning();
    click(primary());
    resetCustomGearCache();
    expect(save).toHaveBeenCalledOnce();
    expect(getCustomGear()[kind][0].traits).toEqual(['agile', 'finesse', 'two-hand-d8', 'versatile-s', 'thrown-20', 'reach-10', 'agile-5', own]);
});

it.each(['Background', 'Classi', 'Eidolon'])('%s rifiuta abilità inesistenti e accetta nomi misti', tab => {
    mount(<CustomPackModal onClose={vi.fn()} />);
    if (tab === 'Eidolon') click(button('Compagni'));
    click(button(tab));
    click(find('.cpm-toolbar .btn-primary'));
    type(field('Nome'), 'Prova');
    if (tab === 'Eidolon') type(field(labels['customPetUi.eidolonType'] + ' 1 Nome'), 'Bruto');
    const skill = field(labels[tab === 'Classi' ? 'customOriginUi.fixedSkills' : tab === 'Eidolon' ? 'customPetUi.eidolonSkills' : 'customPackUi.skills']);
    type(skill, 'Stealth, acrobazai');
    expect(primary().disabled).toBe(true);
    expect(find('[role=alert]').textContent).toMatch(/abilità/i);
    type(skill, 'Stealth, aCROBAZIA');
    expect(primary().disabled).toBe(false);
});

it.each(['Talenti', 'Compagni', 'Stirpi', 'Classi', 'Materiali', 'Incantesimi', 'Armi'])('conferma nella lingua della lista per %s', tab => {
    const entry = { ...def, name: 'Moon', nameIt: 'Luna' };
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, JSON.stringify({
        feats: [entry], ancestries: [{ ...entry, id: 'custom:stirpe' }], classes: [{ ...entry, id: 'custom:classe' }],
        materials: [{ ...entry, id: 'custom:lega', grades: { low: { hp: 60 } } }], spells: [{ ...entry, id: 'custom:magia' }],
    }));
    upsertCustomPet('animalCompanions', sanitizeCustomAnimalCompanion(entry)!);
    if (tab === 'Armi') upsertCustomGear('weapons', sanitizeCustomWeapon(entry)!);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    mount(<CustomPackModal onClose={vi.fn()} />);
    if (tab !== 'Armi') click(button(tab));
    click(find('.cpm-row-actions .danger'));
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('"Luna"'));
});

it('uno speciale eliminato resta rimovibile senza mostrare il codice', () => {
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, JSON.stringify({ classes: [{ ...def, specials: [{ specialId: 'custom:sparito', level: 1 }] }] }));
    mount(<CustomClassEditor onChanged={vi.fn()} />);
    click(button(labels['customPackUi.edit']));
    expect(find('.cpm-req-type').textContent).toBe(labels['customPackUi.missing']);
    click(find('.cpm-req-row button'));
    expect(document.querySelector('.cpm-req-type')).toBeNull();
});

it('trova la traduzione di Heal anche col catalogo inglese', async () => {
    const heal = getSpells().find(s => s.name === 'Heal')!;
    await loadContentTranslations();
    mount(<CustomEffectEditor effects={[{ kind: 'focus-spell', spellId: heal.id }]} onChange={vi.fn()} />, 'en');
    type(find('.cpm-spell-picker input'), getContentNameIt('spell', heal.name)!);
    expect([...document.querySelectorAll('.cpm-spell-results button')].map(b => b.textContent)).toContain('Heal (1)');
});

it('cerca un incantesimo in entrambe le lingue, lo mostra in italiano anche in anteprima e permette la rimozione', () => {
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, JSON.stringify({
        feats: [{ ...def, effects: [{ kind: 'focus-spell', spellId: 'custom:sparito' }] }],
        spells: [{ id: 'custom:luna', name: 'Silvermoon', nameIt: 'Lunargento' }],
    }));
    mount(<CustomPackModal onClose={vi.fn()} />);
    click(button(labels['customPackUi.edit']));
    const picker = () => find('.cpm-spell-picker strong').textContent;
    const preview = () => find('.cpm-preview li').textContent;
    expect(picker()).toBe(labels['customPackUi.missing']);
    expect(preview()).toContain(labels['customPackUi.missing']);
    for (const q of ['SILVERMOON', 'lunargento']) {
        type(find('.cpm-spell-picker input'), q);
        const result = find('.cpm-spell-results button');
        expect(result.textContent).toContain('Lunargento');
        click(result);
        expect(picker()).toBe('Lunargento');
        expect(preview()).toContain('Lunargento');
    }
    click(find('.cpm-effect-head button'));
    expect(document.querySelector('.cpm-preview li')).toBeNull();
});

it.each([
    [CUSTOM_PACK_STORAGE_KEY, 'feats', addFeat],
    [CUSTOM_GEAR_STORAGE_KEY, 'weapons', addWeapon],
    [CUSTOM_PETS_STORAGE_KEY, 'animalCompanions', addPet],
] as const)('due schede modificano voci diverse dello stesso elenco %s', (key, list, add) => {
    add();
    const other = JSON.parse(localStorage.getItem(key)!);
    other[list].push({ ...other[list][0], id: 'custom:due', name: 'Due' });
    localStorage.setItem(key, JSON.stringify(other));
    const updated = { ...def, name: 'Nuovo' };
    if (list === 'feats') upsertCustomDefinition(list, sanitizeCustomFeat(updated)!);
    else if (list === 'weapons') upsertCustomGear(list, sanitizeCustomWeapon(updated)!);
    else upsertCustomPet(list, sanitizeCustomAnimalCompanion(updated)!);
    expect(JSON.parse(localStorage.getItem(key)!)[list].map((x: typeof def) => x.name).sort()).toEqual(['Due', 'Nuovo']);
});

it('modificatore di attributo e limite DES conservano il meno fino al salvataggio', () => {
    const save = vi.fn();
    mount(<CustomItemModal onClose={vi.fn()} onSave={save} />);
    type(find('#custom-item-name'), 'Anello');
    for (const kind of ['ability-modifier', 'max-dex-cap']) {
        change(find('.cpm-add-effect select'), kind);
        click(find('.cpm-add-effect button'));
        type(find('[data-kind="' + kind + '"] [aria-label="' + labels['customPackUi.valueNumber'] + '"]'), '-2');
    }
    click(button(labels['customItem.addModifier']));
    type(field(labels['customItem.value']), '-2');
    click(primary());
    expect(save.mock.calls[0][0]).toMatchObject({ modifiers: [{ value: -2 }], effects: [{ value: -2 }, { value: -2 }] });
});

it.each([
    ['resistance', ''], ['weakness', '-1'], ['bonus', '0'], ['speed', '0'],
    ['resistance', '1.5'], ['bonus', 'abc'], ['weakness', '100'],
])('modificatore %s con valore "%s" blocca Salva e spiega il motivo', (kind, invalid) => {
    mount(<CustomItemModal onClose={vi.fn()} onSave={vi.fn()} />);
    type(find('#custom-item-name'), 'Anello');
    click(button(labels['customItem.addModifier']));
    change(field(labels['customItem.modifierKind']), kind);
    const value = field(labels[kind === 'speed' ? 'customItem.speedFeet' : 'customItem.value']);
    type(value, invalid);
    expect(primary().disabled).toBe(true);
    expect(find('[role=alert]').textContent).toMatch(/valore|velocità/i);
    type(value, kind === 'bonus' ? '-2' : '3');
    expect(primary().disabled).toBe(false);
});
it.each([
    ['language', 'customPackUi.language', 'Elfico'],
    ['sense', 'customPackUi.sense', 'Scurovisione'],
    ['extra-damage', 'customEffect.weaponTraits', 'agile, accurata'],
] as const)('effetto %s controlla il termine e accetta il nome italiano', (kind, key, valid) => {
    const save = vi.fn();
    mount(<CustomItemModal onClose={vi.fn()} onSave={save} />);
    type(find('#custom-item-name'), 'Anello');
    change(find('.cpm-add-effect select'), kind);
    click(find('.cpm-add-effect button'));
    type(field(labels[key]), valid);
    expect(primary().disabled).toBe(false);
    expect(document.querySelector('[role=status]')).toBeNull();
    type(field(labels[key]), own);
    warning();
    click(primary());
    const effect = createCustomEquippedItem(save.mock.calls[0][0]).custom?.effects?.[0];
    expect(effect).toMatchObject(kind === 'extra-damage' ? { weaponTraits: [own] } : { [kind]: own });
});

it.each(['attack', 'damage'])('filtro %s avvisa senza bloccare e preserva il tratto', target => {
    const save = vi.fn();
    mount(<CustomItemModal onClose={vi.fn()} onSave={save} />);
    type(find('#custom-item-name'), 'Anello');
    click(find('.cpm-add-effect button'));
    change(field(labels['customPackUi.target']), target);
    type(field(labels['customEffect.weaponTraits']), own + ', reach 10');
    warning();
    click(primary());
    expect(createCustomEquippedItem(save.mock.calls[0][0]).custom?.effects?.[0]).toMatchObject({ weaponTraits: [own, 'reach-10'] });
});
it('tutti i nomi dei sensi nei due dizionari sono accettati anche a lingua invertita', () => {
    for (const dictionary of [en, labels]) {
        for (const [name, text] of Object.entries(dictionary)) {
            const slug = /^(?:senses|customItem\.sense)\.([a-z-]+)$/.exec(name)?.[1];
            if (slug && !['precise', 'imprecise', 'vague'].includes(slug)) expect(customSenseId(text), text).toBe(slug);
        }
    }
});

it.each(['resistance', 'weakness'])('%s senza tipo valido non si salva', kind => {
    mount(<CustomItemModal onClose={vi.fn()} onSave={vi.fn()} />);
    type(find('#custom-item-name'), 'Anello');
    click(button(labels['customItem.addModifier']));
    change(field(labels['customItem.modifierKind']), kind);
    const damage = field(labels['customItem.damageType']);
    for (const invalid of ['', '1!', 'inesistente']) {
        type(damage, invalid);
        expect(primary().disabled).toBe(true);
        expect(find('[role=alert]').textContent).toMatch(/tipo di danno/i);
    }
    type(damage, 'Freddo');
    expect(primary().disabled).toBe(false);
    type(damage, 'cold');
    expect(primary().disabled).toBe(false);
});
it('Eidolon piccolo o medio nelle opzioni della scheda', () => {
    mount(<CustomPetEditor />);
    click(button('Eidolon'));
    click(primary());
    type(field('Nome'), 'Spirito');
    type(field(labels['customPetUi.eidolonType'] + ' 1 Nome'), 'Bruto');
    click([...document.querySelectorAll('label')].find(l => l.textContent?.includes(labels['customPetUi.canBeSmall']))!.querySelector('input')!);
    type(field(labels['customPetUi.eidolonSkills']), 'Arcana, Acrobazia, Furtività');
    expect(primary().disabled).toBe(true);
    type(field(labels['customPetUi.eidolonSkills']), 'Arcana, Acrobazia');
    click(primary());
    const { id } = getCustomPets().eidolons[0];
    const pet = createEidolon('Nube', id, 1, 'str');
    if (!isEidolonPet(pet)) throw new Error('Eidolon');
    const onChange = vi.fn();
    mount(<EidolonOptions character={createEmptyCharacter()} data={pet.data} templateId={id}
        shrinkSizes={[]} weightyEligible={[]} onChange={onChange} />);
    const size = find('.eidolon-options select');
    expect([...size.querySelectorAll('option')].map(o => o.value)).toEqual(['small', 'medium']);
    change(size, 'medium');
    expect(onChange).toHaveBeenCalledWith({ size: 'medium' });
});

it('Eidolon ignora il secondo tipo vuoto ma richiede il nome se compilato', () => {
    mount(<CustomPetEditor />);
    click(button('Eidolon'));
    click(primary());
    type(field('Nome'), 'Spirito');
    type(field(labels['customPetUi.eidolonType'] + ' 1 Nome'), 'Bruto');
    click(button(labels['customPetUi.addEidolonType']));
    expect(primary().disabled).toBe(false);
    const second = field(labels['customPetUi.eidolonType'] + ' 2 ' + labels['customPackUi.nameIt']);
    type(second, 'Ombra');
    expect(primary().disabled).toBe(true);
    type(second, '');
    click(primary());
    expect(getCustomPets().eidolons[0].types).toHaveLength(1);
});

it.each(['Compagni', 'Stirpi', 'Classi', 'Materiali', 'Incantesimi'])('%s segue Rimuovi, Importa e la seconda scheda', async tab => {
    addPet();
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, JSON.stringify({
        ancestries: [def], classes: [{ ...def, id: 'custom:classe' }], materials: [{ ...def, id: 'custom:lega', grades: { low: { hp: 60 } } }],
        spells: [{ ...def, id: 'custom:magia' }],
    }));
    resetCustomPackCache();
    const data = exportCustomPackJson().replaceAll('"Uno"', '"Importato"');
    mount(<CustomPackModal onClose={vi.fn()} />);
    click(button(tab));
    const rows = () => [...document.querySelectorAll('.cpm-list .cpm-row-name')].map(r => r.textContent);
    expect(rows().join()).toContain('Uno');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    removePack();
    expect.soft(rows()).toEqual([]);
    await act(async () => {
        const input = find('[data-testid=cpm-import-input]');
        Object.defineProperty(input, 'files', { value: [{ text: async () => data }] });
        input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect.soft(rows().join()).toContain('Importato');
    const key = tab === 'Compagni' ? CUSTOM_PETS_STORAGE_KEY : CUSTOM_PACK_STORAGE_KEY;
    localStorage.removeItem(key);
    notify(key);
    expect(rows()).toEqual([]);
});
it('la bozza aperta resta visibile e segnala la voce modificata altrove', () => {
    addFeat();
    mount(<CustomPackModal onClose={vi.fn()} />);
    click(button(labels['customPackUi.edit']));
    type(field('Nome'), 'Qui');
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, JSON.stringify({ feats: [def, { ...def, id: 'custom:due' }] }));
    notify(CUSTOM_PACK_STORAGE_KEY);
    expect(field('Nome').value).toBe('Qui');
    expect(primary().disabled).toBe(false);
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, JSON.stringify({ feats: [{ ...def, name: 'Fuori' }] }));
    notify(CUSTOM_PACK_STORAGE_KEY);
    expect(field('Nome').value).toBe('Qui');
    expect(document.body.textContent).toMatch(/altra scheda/i);
    expect(primary().disabled).toBe(true);
});
it('in conflitto l’avviso generale consiglia di esportare e ricaricare', () => {
    addFeat();
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, JSON.stringify({ feats: [{ ...def, name: 'Fuori' }] }));
    upsertCustomDefinition('feats', sanitizeCustomFeat({ ...def, name: 'Qui' })!);
    mount(<StorageErrorNotice />);
    expect(document.body.textContent).toMatch(/esporta.*ricarica/i);
    expect(document.body.textContent).not.toMatch(/libera spazio/i);
});
it.each([true, false])('Riprova dopo memoria piena unisce id diversi su disco, in memoria e nella lista (avviso %s)', event => {
    const storage = localStorage;
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => storage.getItem(key),
        setItem: () => { throw new DOMException('full', 'QuotaExceededError'); },
    });
    addFeat();
    vi.stubGlobal('localStorage', storage);
    mount(<><StorageErrorNotice /><CustomPackModal onClose={vi.fn()} /></>);
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, JSON.stringify({ feats: [{ id: 'custom:due', name: 'Due' }] }));
    if (event) notify(CUSTOM_PACK_STORAGE_KEY);
    act(retryCustomSaves);
    expect(JSON.parse(localStorage.getItem(CUSTOM_PACK_STORAGE_KEY)!).feats).toHaveLength(2);
    expect(getCustomPack().feats).toHaveLength(2);
    expect(document.querySelectorAll('.cpm-list .cpm-row-name')).toHaveLength(2);
    expect(document.querySelector('.storage-error-notice')).toBeNull();
});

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
    expect(ask.mock.calls[0][0]).toContain('Non si può annullare');
    expect(en['customPackUi.removePackConfirm']).toMatch(/cannot be undone/i);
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
    expect(document.body.textContent).not.toContain('custom:');
    expect(actions[3].parentElement?.textContent).toContain('Livello 1');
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

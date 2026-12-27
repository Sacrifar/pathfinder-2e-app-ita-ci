// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { SkillActionsModal } from './SkillActionsModal';
import { EsotericPolymathModal } from './EsotericPolymathModal';
import { CustomPackModal } from './CustomPackModal';
import { CustomPetEditor } from './CustomPetEditor';
import { DefensePanel } from './DefensePanel';
import { ActionsPanel } from './ActionsPanel';
import { HeritageBrowser } from './HeritageBrowser';
import { getShields } from '../../data/pf2e-loader';
import { getVersatileHeritages, ancestries } from '../../data';
import { applyArmedModifiers } from '../../utils/optionalRollStore';
import { getMagicalTricksterSpellModifiers } from '../../utils/rogueSneakAttack';
import { CUSTOM_PACK_STORAGE_KEY, emptyCustomPack, resetCustomPackCache } from '../../utils/customPack';

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.setItem('pf2e-language', 'it');
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
});
afterEach(() => {
    act(() => root.unmount());
    host.remove();
    localStorage.clear();
    resetCustomPackCache();
    vi.unstubAllGlobals();
});
const show = (el: React.ReactNode) => act(async () => root.render(<LanguageProvider>{el}</LanguageProvider>));
const click = (el: Element) => act(async () => (el as HTMLElement).click());
const key = (el: Element, value: string) => act(async () => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }));
});
const field = (el: HTMLInputElement, value: string) => act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
});

it('Sangue di Drago conserva le minuscole anche nel tratto', async () => {
    const heritage = getVersatileHeritages().find(h => h.name === 'Dragonblood')!;
    await show(<HeritageBrowser ancestryId={ancestries.find(a => a.name === 'Human')!.id} currentHeritageId={heritage.id}
        onClose={vi.fn()} onSelect={vi.fn()} />);
    const badge = [...host.querySelectorAll('.detail-badges .trait')].find(el => el.textContent === 'Sangue di Drago')!;
    expect(badge.classList.contains('badge-nocase')).toBe(true);
});

it('Azioni: Classe include Colpo Reattivo e i talenti attivi, anche con filtri chiusi sul telefono', async () => {
    const character = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1,
        feats: [{ featId: 'double-slice', source: 'class' as const, level: 1 }] };
    await show(<ActionsPanel character={character} collapsibleFilters onActionClick={vi.fn()} />);
    const toggle = host.querySelector('.actions-panel .header-btn')!;
    await click(toggle);
    const category = (index: number) => host.querySelectorAll('.actions-filters')[1].querySelectorAll('button')[index];
    expect(category(3).textContent).toContain('(2)');
    await click(category(3));
    const names = () => [...host.querySelectorAll('.action-name')].map(e => e.textContent);
    expect(names()).toHaveLength(2);
    expect(names()).toContain('Colpo Reattivo');
    await click(host.querySelectorAll('.actions-filters')[0].querySelectorAll('button')[4]);
    await field(host.querySelector('.actions-search input')!, 'reattivo');
    await click(toggle);
    expect(names()).toEqual(['Colpo Reattivo']);
});

it('Azioni: Offesa comprende Colpire, Movimento comprende Avanzare', async () => {
    await show(<ActionsPanel character={createEmptyCharacter()} onActionClick={vi.fn()} />);
    const categories = host.querySelectorAll('.actions-filters')[1].querySelectorAll('button');
    await click(categories[5]);
    expect.soft(host.querySelector('.actions-grid')!.textContent).toContain('Colpire');
    await click(categories[6]);
    expect(host.querySelector('.actions-grid')!.textContent).toContain('Avanzare');
    expect(host.querySelector('.actions-grid')!.textContent).not.toContain('Colpire');
});

it('Difesa distingue la copia al braccio, la nuova e quella distrutta, propone la nuova', async () => {
    const shield = getShields().find(s => s.name === 'Steel Shield')!;
    const equipment = [18, undefined, 0, 27].map((currentHP, i) => ({
        id: shield.id, instanceId: 'copy-' + i, name: shield.name, bulk: 1, invested: false, worn: false,
        customization: { currentHP, ...(i === 3 ? { material: 'custom:missing' as const } : {}) },
    }));
    const update = vi.fn();
    await show(<DefensePanel character={{ ...createEmptyCharacter(), equipment, equippedShield: shield.id,
        equippedShieldInstanceId: 'copy-0', shieldState: { currentHp: 10, raised: false } }} ac={15} onCharacterUpdate={update} />);
    expect.soft(host.querySelector('.status-badge.broken')?.textContent).toBe('Rotto');
    await click(host.querySelector('.shield-slot-content .equipped-item')!);
    await click([...host.querySelectorAll('.equipment-list-item')].find(el => el.textContent?.includes(shield.nameIt!))!);
    const select = host.querySelector<HTMLSelectElement>('.shield-copy-select')!;
    expect([...select.options].map(o => o.textContent)).toEqual([
        expect.stringMatching(/10 PF.*Indossato.*Rotto/), expect.stringMatching(/20 PF$/), expect.stringMatching(/0 PF.*Distrutto/),
        expect.stringMatching(/27 PF$/), // A missing custom material preserves stored HP, as in defenseEquip.
    ]);
    expect(select.selectedIndex).toBe(1);
    expect.soft(host.querySelector('.give-btn')?.textContent).toContain('Usa la tua copia');
    await click(host.querySelector('.give-btn')!);
    expect(update.mock.calls[0][0]).toMatchObject({ equippedShieldInstanceId: 'copy-1', shieldState: { currentHp: 20 } });
});

it.each([[0, 15], [10, 15], [0, 10]])('Difesa fra %i e %i PF propone la copia in condizioni migliori', async (first, second) => {
    const shield = getShields().find(s => s.name === 'Steel Shield')!;
    const equipment = [first, second].map(hp => ({ id: shield.id, instanceId: 'copy-' + hp, name: shield.name, bulk: 1, invested: false, worn: false,
        customization: { currentHP: hp } }));
    await show(<DefensePanel character={{ ...createEmptyCharacter(), equipment }} ac={15} onCharacterUpdate={vi.fn()} />);
    await click([...host.querySelectorAll('.equip-btn')].find(el => el.textContent?.includes('Equipaggia scudo'))!);
    await click([...host.querySelectorAll('.equipment-list-item')].find(el => el.textContent?.includes(shield.nameIt!))!);
    expect(host.querySelector<HTMLSelectElement>('.shield-copy-select')!.value).toBe('copy-' + second);
});

it('Difesa imbraccia la seconda copia con i suoi PF', async () => {
    const shield = getShields().find(s => s.name === 'Steel Shield')!;
    const update = vi.fn();
    const equipment = [10, 15].map(hp => ({ id: shield.id, instanceId: 'copy-' + hp, name: shield.name, bulk: 1, invested: false, worn: false,
        customization: { currentHP: hp, customName: 'Scudo ' + hp } }));
    await show(<DefensePanel character={{ ...createEmptyCharacter(), equipment }} ac={15} onCharacterUpdate={update} />);
    await click([...host.querySelectorAll('.equip-btn')].find(el => el.textContent?.includes('Equipaggia scudo'))!);
    await click([...host.querySelectorAll('.equipment-list-item')].find(el => el.textContent?.includes(shield.nameIt!))!);
    const select = host.querySelector<HTMLSelectElement>('.shield-copy-select')!;
    expect(select).toBeTruthy();
    expect(select.options[1].textContent).toContain('Scudo 15');
    await act(async () => { select.selectedIndex = 1; select.dispatchEvent(new Event('change', { bubbles: true })); });
    await click(host.querySelector('.give-btn')!);
    expect(update.mock.calls[0][0].shieldState.currentHp).toBe(15);
});

it('il titolo del danno di Combustione ha il furtivo in italiano', async () => {
    await show(null);
    const mods = getMagicalTricksterSpellModifiers({ ...createEmptyCharacter(), level: 4, classId: getClassIdByName('Rogue')!,
        feats: [{ featId: 'magical-trickster', level: 4, source: 'class' }] });
    expect(applyArmedModifiers('spell-damage', 0, [], undefined, undefined, false, mods).labelSuffix)
        .toBe(' (+1d6 Attacco Furtivo (incantesimo))');
});

it.each([['it', 'A $& {B} Lore', 'Sapienza (A $& {B})'], ['en', 'A $& {B} Lore', 'A $& {B} Lore'],
    ['it', 'Medicine', 'Medicina'], ['it', 'Scribing Lore', 'Sapienza']])('Ricordare Conoscenze %s %s', async (language, skill, label) => {
    localStorage.setItem('pf2e-language', language);
    await show(<SkillActionsModal isOpen onClose={vi.fn()} skillName={skill} characterProficiency="untrained" />);
    const title = [...host.querySelectorAll('.action-title')].find(el => el.textContent === (language === 'it' ? 'Ricordare Conoscenze' : 'Recall Knowledge'));
    expect(title).toBeTruthy();
    await click(title!);
    expect(title!.closest('.skill-action-card')!.querySelector('.action-description')!.textContent).toContain(label);
});

it('Mentire evidenzia entrambi gli esiti', async () => {
    await show(<SkillActionsModal isOpen onClose={vi.fn()} skillName="Deception" characterProficiency="trained" />);
    await click([...host.querySelectorAll('.action-title')].find(el => el.textContent === 'Mentire')!);
    expect([...host.querySelectorAll('.degree-label')].map(el => el.textContent)).toEqual(['Successo:', 'Fallimento:']);
});

it('libro su schermo tattile: Aggiungi non apre automaticamente la tastiera', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(pointer: coarse)' }));
    await show(<EsotericPolymathModal isOpen onClose={vi.fn()} onCharacterUpdate={vi.fn()}
        character={{ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 4 }} />);
    await click(host.querySelector('.spellbook-header button')!);
    const input = host.querySelector<HTMLInputElement>('.search-input')!;
    expect(input).toBeTruthy();
    expect(document.activeElement === input).toBe(false);
    input.focus();
    expect(document.activeElement === input).toBe(true);
});

it('libro: focus, Esc a due passi e selezione da tastiera', async () => {
    const close = vi.fn(), update = vi.fn();
    await show(<EsotericPolymathModal isOpen onClose={close} onCharacterUpdate={update}
        character={{ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 4 }} />);
    const add = host.querySelector<HTMLButtonElement>('.spellbook-header button')!;
    add.focus();
    await click(add);
    const input = host.querySelector<HTMLInputElement>('.search-input')!;
    expect(parseFloat(host.querySelector<HTMLElement>('.manual-spell-checkbox')!.style.paddingTop)).toBeGreaterThanOrEqual(10);
    expect.soft(document.activeElement === input).toBe(true);
    await field(input, 'paura');
    await key(input, 'Escape');
    expect.soft(close).not.toHaveBeenCalled();
    expect.soft(host.querySelector('.spell-browser-overlay') === null).toBe(true);
    expect.soft(document.activeElement === add).toBe(true);
    await click(add);
    const item = host.querySelector<HTMLElement>('.browser-spell-item')!;
    expect.soft(item.tabIndex).toBe(0);
    await key(item, 'Enter');
    expect(update).toHaveBeenCalledTimes(1);
    await key(add, 'Escape');
    expect(close).toHaveBeenCalledTimes(1);
});

it('compagni: la barra con Salva e il motivo del blocco resta fuori dai campi con padding', async () => {
    await show(<CustomPetEditor />);
    await click(host.querySelector('.cpm-toolbar .btn-primary')!);
    const bar = host.querySelector('.cpm-editor-actions')!;
    expect(bar.closest('.cpe-editor')).toBeNull();
    expect(bar.querySelector('[role=alert]')?.textContent).toBeTruthy();
    expect(bar.querySelector<HTMLButtonElement>('.btn-primary')!.disabled).toBe(true);
});

it('modifica da un’altra scheda: la barra di Salva contiene il motivo del blocco', async () => {
    const bg = { id: 'custom:prova', name: 'Zeta', description: '', traits: [], effects: [], skills: [] };
    const write = (name: string) => localStorage.setItem(CUSTOM_PACK_STORAGE_KEY,
        JSON.stringify({ ...emptyCustomPack(), backgrounds: [{ ...bg, name }] }));
    write('Zeta');
    await show(<CustomPackModal onClose={vi.fn()} />);
    await click([...host.querySelectorAll('[role=tab]')].find(el => el.textContent?.startsWith('Background'))!);
    await click(host.querySelector('.cpm-row-actions button:nth-child(2)')!);
    expect(host.querySelector<HTMLButtonElement>('.cpm-editor-actions .btn-primary')!.disabled).toBe(false);
    await act(async () => {
        write('Altra versione');
        window.dispatchEvent(new StorageEvent('storage', { key: CUSTOM_PACK_STORAGE_KEY }));
    });
    expect(host.querySelector<HTMLButtonElement>('.cpm-editor-actions .btn-primary')!.disabled).toBe(true);
    expect(host.querySelector('.cpm-editor-actions [role=alert]')?.textContent).toContain('Un’altra scheda');
});

it('avvisi nel pacchetto: errore accanto a Salva, talento ignoto non bloccante', async () => {
    await show(<CustomPackModal onClose={vi.fn()} />);
    await click([...host.querySelectorAll('[role=tab]')].find(el => el.textContent?.startsWith('Background'))!);
    await click(host.querySelector('.cpm-toolbar .btn-primary')!);
    expect.soft(!!host.querySelector('.cpm-editor-actions [role=alert]')).toBe(true);
    await field(host.querySelector('.cpm-editor input[type=text]')!, 'Zeta');
    const feat = host.querySelector<HTMLInputElement>('input[aria-label^="Talento del background"]')!;
    await field(feat, 'Robustezza');
    const warning = () => feat.closest('label')!.querySelector('[role=status]');
    expect(warning()).toBeNull();
    await field(feat, 'RobustezzaXYZ');
    expect(warning()).toBeTruthy();
    expect(host.querySelector<HTMLButtonElement>('.cpm-editor-actions .btn-primary')!.disabled).toBe(false);
});

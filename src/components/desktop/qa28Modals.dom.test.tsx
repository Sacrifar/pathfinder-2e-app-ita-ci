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
import { CustomBuffModal } from './CustomBuffModal';
import { CustomPetEditor } from './CustomPetEditor';
import { DefensePanel } from './DefensePanel';
import { ActionsPanel } from './ActionsPanel';
import { FeatsPanel } from './FeatsPanel';
import { HeritageBrowser } from './HeritageBrowser';
import { getBackgrounds, getFeatById, getFeats, getShields } from '../../data/pf2e-loader';
import { subordinateActions } from '../../utils/actionCategories';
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

it('Azioni: il numero su Classe segue costo e ricerca anche prima di aprire la categoria', async () => {
    const character = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1,
        feats: [{ featId: 'double-slice', source: 'class' as const, level: 1 }] };
    await show(<ActionsPanel character={character} onActionClick={vi.fn()} />);
    const [cost, category] = host.querySelectorAll('.actions-filters');
    const button = category.querySelectorAll('button')[3];
    const rows = () => host.querySelectorAll('.action-name').length;
    await click(cost.querySelectorAll('button')[1]);
    expect.soft(button.textContent).toContain('(0)');
    await click(button);
    expect(rows()).toBe(0);
    await click(cost.querySelectorAll('button')[0]);
    await field(host.querySelector('.actions-search input')!, 'reattivo');
    expect(rows()).toBe(1);
    expect.soft(button.textContent).toContain('(1)');
    await field(host.querySelector('.actions-search input')!, '');
    expect(rows()).toBe(2);
    expect(button.textContent).toContain('(2)');
});

it('Editor: il fuoco sotto la barra risale anche se la spiegazione occupa più righe', async () => {
    await show(<CustomBuffModal onSave={vi.fn()} onClose={vi.fn()} />);
    const body = host.querySelector<HTMLElement>('.modal-content')!;
    const bar = body.querySelector<HTMLElement>('.cpm-editor-actions')!;
    const add = body.querySelector<HTMLButtonElement>('.cpm-add-effect button')!;
    body.getBoundingClientRect = () => new DOMRect(0, 100, 375, 712);
    bar.getBoundingClientRect = () => new DOMRect(0, 700, 375, 112);
    add.getBoundingClientRect = () => new DOMRect(10, 760, 150, 44);
    await act(async () => add.focus());
    expect(body.scrollTop).toBeGreaterThanOrEqual(108);
    const before = body.scrollTop;
    await act(async () => bar.querySelector('button')!.focus());
    expect(body.scrollTop).toBe(before);
});

it('Editor: il pulsante premuto col puntatore resta sotto il dito, il campo di testo risale', async () => {
    await show(<CustomBuffModal onSave={vi.fn()} onClose={vi.fn()} />);
    const body = host.querySelector<HTMLElement>('.modal-content')!;
    const bar = body.querySelector<HTMLElement>('.cpm-editor-actions')!;
    const add = body.querySelector<HTMLButtonElement>('.cpm-add-effect button')!;
    const description = body.querySelector('textarea')!;
    bar.getBoundingClientRect = () => new DOMRect(0, 700, 375, 112);
    add.getBoundingClientRect = description.getBoundingClientRect = () => new DOMRect(10, 682, 150, 44);
    // happy-dom equates :focus-visible with :focus, even on a pointer press.
    const matches = add.matches.bind(add);
    add.matches = selector => selector !== ':focus-visible' && matches(selector);
    await act(async () => add.focus());
    expect.soft(body.scrollTop).toBe(0);
    await act(async () => description.focus());
    expect(body.scrollTop).toBe(31);
});

it('Bonus personale: la barra spiega Salva disabilitato e si aggiorna con nome ed effetti', async () => {
    await show(<CustomBuffModal onSave={vi.fn()} onClose={vi.fn()} />);
    const bar = host.querySelector('.cpm-editor-actions')!;
    const reason = () => bar.querySelector('[role=alert]')?.textContent;
    const name = host.querySelector<HTMLInputElement>('.cpm-editor input')!;
    const save = bar.querySelector<HTMLButtonElement>('.btn-primary')!;
    await field(name, 'Prova');
    expect.soft(reason()).toBe('Aggiungi almeno un effetto.');
    await field(name, '  ');
    await click(host.querySelector('.cpm-add-effect button')!);
    expect(save.disabled).toBe(true);
    expect.soft(reason()).toBe('Dai un nome al bonus.');
    await field(name, 'Prova');
    expect(save.disabled).toBe(false);
    expect(reason()).toBeUndefined();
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

it('Azioni: Offesa e Movimento distinguono i Colpi e i Passi eseguiti da inneschi, difese e bonus', async () => {
    localStorage.setItem('pf2e-language', 'en');
    const attacks = ['Vicious Swing', 'Double Slice', 'Hunted Shot', 'Twin Takedown', 'Perfect Finisher',
        'Bleeding Finisher', 'Retreating Finisher', 'Sudden Charge', 'Parting Shot', 'Mobile Finisher', 'Targeting Finisher'];
    const others = ['Reactive Shield', 'Bespell Strikes', 'Dueling Parry', 'Tiger Stance', 'Running Reload',
        'Repel Assault', 'Profane Bargain', 'Clockwork Celerity', 'Shielded Attrition', 'Pack Performance'];
    const grants = ['Acrobat Dedication', 'Virtuosic Dancer', 'Captain Dedication', 'Necromancer Dedication'];
    const feats = [...attacks, ...others, ...grants].map((name, i) => {
        const feat = getFeatById(name.toLowerCase().replaceAll(' ', '-'))!;
        return { featId: i % 2 ? feat.rawId! : feat.id, source: 'class' as const, level: 1 };
    });
    await show(<ActionsPanel character={{ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 20, feats }} onActionClick={vi.fn()} />);
    const names = () => [...host.querySelectorAll('.action-name')].map(e => e.textContent);
    expect(names()).toEqual(expect.arrayContaining([...attacks, ...others, 'Avert Gaze', 'Dancing Dodge', 'Command a Thrall', 'Direct Follower']));
    const categories = host.querySelectorAll('.actions-filters')[1].querySelectorAll('button');
    await click(categories[5]);
    expect.soft(names()).toEqual(expect.arrayContaining([...attacks, 'Reactive Strike']));
    for (const name of [...others, 'Avert Gaze', 'Dancing Dodge']) expect.soft(names()).not.toContain(name);
    await click(categories[6]);
    expect.soft(names()).toEqual(expect.arrayContaining(['Sudden Charge', 'Running Reload', 'Parting Shot', 'Mobile Finisher', 'Retreating Finisher']));
    expect.soft(names()).toEqual(expect.arrayContaining(['Dancing Dodge', 'Shielded Attrition']));
    for (const name of ['Tiger Stance', 'Reactive Strike', 'Double Slice', 'Clockwork Celerity', 'Command a Thrall', 'Direct Follower', 'Pack Performance']) {
        expect.soft(names()).not.toContain(name);
    }
});

it('Movimento include salti e altre modalità di movimento eseguite, esclude condizioni, elenchi e bonus', async () => {
    const moves = ['Flying Kick', 'Sudden Leap', 'Swift Leap', "Benefactor's Wings", 'Falcon Swoop', 'Shark Attack',
        'Marine Jet', 'Black Powder Boost', 'Wing Bounce', 'Skyseeker', 'Feral Scramble', 'Flamboyant Leap',
        'Dashing Pounce', 'Wheeling Grab', 'Swim Through Earth', 'Fleeting Shadow', 'Rolling White Bottle Form'];
    const others = ['Felling Strike', 'Levering Strike', 'Space-Time Shift', 'Trampling Charge', 'Gusting Spell',
        'Born to the Trees', 'Convocation of Earth and Moon', 'Ashen Veil', 'Eye of the Arclords', 'Malleable Movement'];
    await checkActionFilter(6, moves, others);
    for (const text of ['High Jump.', 'You Long Jump.', 'Make a Leap.', 'You can make a High Jump.']) {
        expect.soft(subordinateActions(text, []).performsMove, text).toBe(true);
    }
    for (const text of ['<p><strong>Trigger</strong> You Leap.</p>', 'When you Fly, gain a bonus.',
        'If you Climb and Leap, you fall.', 'If you Swim, Sneak, or Crawl, roll twice.', 'Your ally can Fly.']) {
        expect.soft(subordinateActions(text, []).performsMove, text).toBe(false);
    }
});

it('Offesa include la scelta fra armi dello scudo e gli Spellstrike qualificati, esclude attacchi altrui o successivi', async () => {
    await checkActionFilter(5, ['Shield Wallop', 'Unsheathing the Sword-Light'], ['Flashy Dodge', 'Bullseye', 'Smite',
        'Exploding Bullet', 'To Battle!', 'Friendly Toss', 'Converge', 'Flow of War', 'Borrow Time', 'Final Spite']);
});

async function checkActionFilter(index: number, included: string[], excluded: string[]) {
    localStorage.setItem('pf2e-language', 'en');
    const all = [...included, ...excluded];
    const feats = all.map((name, i) => {
        const feat = getFeats().find(f => f.name === name)!;
        return { featId: i % 2 ? feat.rawId! : feat.id, source: 'bonus' as const, level: 1 };
    });
    await show(<ActionsPanel character={{ ...createEmptyCharacter(), level: 20, feats }} onActionClick={vi.fn()} />);
    const names = () => [...host.querySelectorAll('.action-name')].map(e => e.textContent);
    expect(names()).toEqual(expect.arrayContaining(all));
    const categories = host.querySelectorAll('.actions-filters')[1].querySelectorAll('button');
    await click(categories[index]);
    expect.soft(names().filter(n => all.includes(n!)).sort()).toEqual([...included].sort());
    await click(categories[0]);
    expect(names()).toEqual(expect.arrayContaining(all));
}

it('Effect introduce le istruzioni della reazione Final Spite, di Speed of Arms e di Cycle Elemental Stance', async () => {
    localStorage.setItem('pf2e-language', 'en');
    const backgroundId = getBackgrounds().find(b => b.name === 'Tomb Born')!.id;
    const feats = ['eternal-legend-dedication', 'legend-of-combat', 'five-breath-vanguard-dedication']
        .map(featId => ({ featId, source: 'bonus' as const, level: 1 }));
    await show(<ActionsPanel character={{ ...createEmptyCharacter(), level: 20, backgroundId, feats }} onActionClick={vi.fn()} />);
    const names = () => [...host.querySelectorAll('.action-name')].map(e => e.textContent);
    expect(names()).toEqual(expect.arrayContaining(['Final Spite', 'Speed of Arms', 'Cycle Elemental Stance']));
    const categories = host.querySelectorAll('.actions-filters')[1].querySelectorAll('button');
    await click(categories[5]);
    expect.soft(names()).toEqual(expect.arrayContaining(['Final Spite', 'Speed of Arms']));
    await click(categories[6]);
    expect.soft(names()).toContain('Cycle Elemental Stance');
    expect(subordinateActions('<strong>Effect</strong> When you make a melee Spellstrike, roll twice.', []).performsStrike).toBe(false);
});

it('Azioni: Classe etichetta anche le azioni concesse dai talenti passivi e dalle dedizioni al livello raggiunto', async () => {
    localStorage.setItem('pf2e-language', 'en');
    const feats = ['mated-birds-in-paired-flight', 'safe-elements', 'eldritch-archer-dedication', 'palatine-detective-dedication']
        .map((id, i) => ({ featId: i % 2 ? getFeatById(id)!.rawId! : id, source: 'class' as const, level: 6 }));
    for (const level of [6, 5, 6]) {
        await show(<ActionsPanel character={{ ...createEmptyCharacter(), level, feats }} onActionClick={vi.fn()} />);
        const category = host.querySelectorAll('.actions-filters')[1].querySelectorAll('button')[3];
        await click(category);
        const expected = level === 6 ? ['Eldritch Shot', 'Mystic Aegis', 'Pacifying Infusion', 'Rejoin in Flight'] : [];
        expect.soft(category.textContent).toContain(`(${expected.length})`);
        expect.soft([...host.querySelectorAll('.action-name')].map(e => e.textContent)).toEqual(expected);
        expect.soft([...host.querySelectorAll('.action-source-tag')].map(e => e.textContent)).toEqual(expected.map(() => 'Class'));
    }
});

it.each([false, true])('Talenti dopo la correzione del background omette solo il refuso superato (telefono %s)', async mobile => {
    const bonus = { source: 'bonus' as const, level: 1, customBackgroundGrant: { id: 'custom:typo' } };
    const typo = { ...bonus, featId: 'Robustezzza', choices: ['A'] };
    const fixed = { ...bonus, featId: 'toughness' };
    const inactive = { id: 'custom:typo', inactive: true };
    for (const feats of [[typo], [{ ...typo, customBackgroundGrant: inactive }, fixed], [{ ...fixed, customBackgroundGrant: inactive }]]) {
        const character = { ...createEmptyCharacter(), level: 5, feats };
        await show(<FeatsPanel character={character} hideBrowse={mobile} detailFirst={mobile} onFeatClick={vi.fn()} />);
        expect.soft(host.querySelectorAll('.feat-item')).toHaveLength(1);
        // A current typo or a known suspended grant stays marked, outside the count of owned feats.
        const owned = feats.includes(fixed) ? '1' : '0';
        expect.soft(host.querySelector('.feat-count')?.textContent).toMatch(new RegExp('^' + owned + '\\b'));
        expect.soft(host.querySelector('.group-count')?.textContent).toBe(owned);
        expect.soft(host.querySelector('.feat-item')?.textContent).toContain(feats[0] === typo ? 'Robustezzza' : 'Robustezza');
        expect.soft(host.querySelectorAll('.feat-inactive')).toHaveLength(feats.length === 2 ? 0 : 1);
        if (feats.length === 2) expect(character.feats[0]).toMatchObject({ featId: 'Robustezzza', choices: ['A'] });
    }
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
    await act(async () => { select.selectedIndex = 2; select.dispatchEvent(new Event('change', { bubbles: true })); });
    expect(host.querySelector('.give-btn')?.textContent).toContain('Aggiungi gratis');
    await act(async () => { select.selectedIndex = 1; select.dispatchEvent(new Event('change', { bubbles: true })); });
    expect(host.querySelector('.give-btn')?.textContent).toContain('Usa la tua copia');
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

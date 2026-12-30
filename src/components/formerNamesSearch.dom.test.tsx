// @vitest-environment happy-dom
/**
 * The search fields find an entry by its Italian name of before (batches 1-5 of the official names): the entry shows today's name and a note says
 * which former name brought it there. Real lists, real provider and real data; in English nothing changes.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { loadContentTranslations } from '../data/i18n';
import { getClassIdByName } from '../data/classMetadata';
import { getWeapons } from '../data/pf2e-loader';
import { DiceRollerProvider } from '../hooks/useDiceRoller';
import { LanguageProvider } from '../hooks/useLanguage';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types/character';
import { ContentBrowser } from './browse/ContentBrowser';
import { ArmorOptionsModal } from './desktop/ArmorOptionsModal';
import { PlanChoiceModal } from './desktop/PlanChoiceModal';
import { getFeaturePlanChoices } from '../utils/featurePlanChoices';
import { it as italian } from '../i18n/it';
import { en } from '../i18n/en';
import { CraftingPanel } from './desktop/CraftingPanel';
import { CustomItemModal } from './desktop/CustomItemModal';
import { EquipmentBrowser } from './desktop/EquipmentBrowser';
import { FeatBrowser } from './desktop/FeatBrowser';
import { FeatsPanel } from './desktop/FeatsPanel';
import { GMQuickLookup } from './desktop/GMQuickLookup';
import { GMTreasurePanel } from './desktop/GMTreasurePanel';
import { RitualsPanel } from './desktop/RitualsPanel';
import { SpellsPanel } from './desktop/SpellsPanel';
import { WeaponOptionsModal } from './desktop/WeaponOptionsModal';
import { WeaponsPanel } from './desktop/WeaponsPanel';
import { getArmor } from '../data/pf2e-loader';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const nop = () => undefined;
let container: HTMLDivElement;
let root: Root;
beforeAll(async () => { await loadContentTranslations(); }, 120_000);
beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    document.body.innerHTML = '';
    localStorage.clear();
});

const caster = (): Character => ({
    ...createEmptyCharacter(), id: 'nomi', level: 9, classId: getClassIdByName('Wizard')!,
    spellcasting: { ...createEmptyCharacter().spellcasting, tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', cantrips: [], spellsKnown: [], knownSpells: [], spellSlots: {}, focusSpells: [], rituals: [] },
} as unknown as Character);

async function mount(element: React.ReactElement, language: 'en' | 'it' = 'it') {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider>{element}</DiceRollerProvider></LanguageProvider>); });
}
async function click(selector: string) {
    const node = document.body.querySelector<HTMLElement>(selector);
    expect(node, selector).not.toBeNull();
    await act(async () => { node!.click(); });
}
async function type(selector: string, text: string) {
    const input = document.body.querySelector<HTMLInputElement>(selector);
    expect(input, selector).not.toBeNull();
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text);
        input!.dispatchEvent(new Event('input', { bubbles: true }));
    });
}
const rows = (selector: string) => Array.from(document.body.querySelectorAll(selector)).map(n => n.textContent!.replace(/\s+/g, ' ').trim());
/** The table arrives after the first render: the row with its note shows up without typing again. */
const waitForRow = (selector: string, text: string) => vi.waitFor(async () => {
    await act(async () => { await Promise.resolve(); });
    expect(rows(selector)).toContain(text);
}, { timeout: 5000 });

describe('ricerca col nome italiano di prima', () => {
    it.each([
        ['Bard', 'Polimata', 'Eclettismo'],
        ['Cleric', 'Guerriero Sacro', 'Soldato della Fede'],
        ['Swashbuckler', 'Furfante', 'Briccone'],
        ['Rogue', 'Canaglia', 'Furfante'],
        ['Ranger', 'Suppianto', 'Astuzia Superiore'],
        ['Ranger', 'Superare in Astuzia', 'Astuzia Superiore'],
        ['Witch', 'L’Iscritto', "L'Inscritto"],
        ['Sorcerer', 'Benedetto dal Drago', 'Benedetta dal Drago'],
        ['Wizard', 'Scuola della Forma Proteiforme', 'Scuola della Forma Protean'],
        ['Wizard', 'Scuola della Magia Civica', 'Scuola della Magia Civile'],
        ['Wizard', 'Scuola della Magia da Battaglia', 'Scuola della Magia Bellica'],
        ['Wizard', 'Scuola di Ars Grammatica', "Scuola dell'Ars Grammatica"],
        ['Wizard', 'Scuola di Magia delle Mantidi Rosse', 'Scuola di Magia della Mantide Rossa'],
        ['Summoner', 'Eidolon Pianta', 'Eidolon Vegetale'],
    ])('specializzazioni %s, da «%s» al nome corrente', async (cls, previous, current) => {
        const character = { ...createEmptyCharacter(), classId: getClassIdByName(cls)! };
        const choice = getFeaturePlanChoices(character, {
            language: 'it', t: key => italian[key] ?? key, getName: e => e.nameIt || e.name,
        }).find(slot => slot.id === (cls === 'Wizard' ? 'wizard-school' : 'classSpecialization'))!;
        await mount(<PlanChoiceModal choice={choice} character={character} onCharacterUpdate={nop} onClose={nop} />);
        const selector = '.plan-choice-modal input[type="search"]';
        await type(selector, previous.toUpperCase());
        expect(rows('.plan-choice-list .item-name')).toContain(current);
        await type(selector, current);
        expect(rows('.plan-choice-list .item-name').filter(name => name === current)).toHaveLength(1);
    });

    it.each([
        ['Wizard', 'Proteiforme', 'School of Protean Form'],
        ['Wizard', 'Magia Civica', 'School of Civic Wizardry'],
        ['Wizard', 'da Battaglia', 'School of Battle Magic'],
        ['Wizard', 'Scuola di Ars Grammatica', 'School of Ars Grammatica'],
        ['Wizard', 'Mantidi Rosse', 'Red Mantis Magic School'],
        ['Summoner', 'Pianta', 'Plant Eidolon'],
    ])('in inglese %s trova «%s» e conferma la scelta corrente', async (cls, previous, current) => {
        const character = { ...createEmptyCharacter(), classId: getClassIdByName(cls)! };
        const choice = getFeaturePlanChoices(character, {
            language: 'en', t: key => en[key] ?? key, getName: e => e.name,
        }).find(slot => slot.id === (cls === 'Wizard' ? 'wizard-school' : 'classSpecialization'))!;
        const update = vi.fn();
        await mount(<PlanChoiceModal choice={choice} character={character} onCharacterUpdate={update} onClose={nop} />, 'en');
        await type('.plan-choice-modal input[type="search"]', previous);
        expect(rows('.plan-choice-list .item-name')).toEqual([current]);
        await click('.plan-choice-list .browser-item');
        await click('.plan-choice-modal .modal-btn-primary');
        expect(update.mock.lastCall?.[0].classSpecializationId).toBe(choice.options.find(o => o.label === current)!.value);
    });

    it.each([
        ['it', 'Scudo da lancio 6 m'],
        ['en', 'Shield-Throw 20 ft'],
    ] as const)('Difesa mostra la distanza del Razor Disc in %s', async (language, label) => {
        await mount(<EquipmentBrowser character={createEmptyCharacter()} onClose={nop} onEquipArmor={nop} onEquipShield={nop} onEquipGear={nop} initialTab="shield" />, language);
        await type('input[type="text"]', 'Razor Disc');
        await click('.equipment-list-item');
        expect(rows('.feat-traits .trait-tag')).toContain(label);
    });

    it.each([
        ['War Javelin', 'Lancio 9 m'],
        ['Razor Disc', 'Scudo da lancio 6 m'],
        ['Klar', 'Integrato 1d6 T (versatile P)'],
    ])('Sfoglia mostra il tratto nel dettaglio di %s', async (name, label) => {
        await mount(<ContentBrowser category="equipment" />);
        await type('.search-input input', name);
        const card = Array.from(container.querySelectorAll<HTMLElement>('.content-browser-row'))
            .find(row => Array.from(row.querySelectorAll('h3, span')).some(n => n.textContent === name));
        expect(card).toBeDefined();
        await act(async () => { card!.click(); });
        expect(rows('.trait')).toContain(label);
    });

    it('/browse, incantesimi: «Guarigione» trova Guarire con la nota, dopo i risultati col nome di oggi', async () => {
        await mount(<ContentBrowser category="spells" />);
        await type('input[type="text"]', 'guarigione');
        await waitForRow('.card-title', 'Guarire (prima «Guarigione»)');
        const names = rows('.card-title');
        const firstFormer = names.findIndex(n => n.includes('(prima «'));
        expect(names.slice(firstFormer).every(n => n.includes('(prima «'))).toBe(true);
        expect(names.slice(0, firstFormer).every(n => !n.includes('(prima «'))).toBe(true);
    });

    it('/browse, armi: «Falcione» mostra prima il Falcione di oggi, poi il Falchion che si chiamava così', async () => {
        await mount(<ContentBrowser category="equipment" />);
        await type('input[type="text"]', 'falcione');
        await waitForRow('.card-title', 'Falchion (prima «Falcione»)');
        expect(rows('.card-title')[0]).toBe('Falcione');
    });

    it.each([
        ['feats', 'abbandono sconsiderato', 'Sfrenato Abbandono (prima «Abbandono Sconsiderato»)'],
        ['actions', 'alzare uno scudo', 'Alzare lo Scudo (prima «Alzare uno Scudo»)'],
        ['conditions', 'infiacchito', 'Indebolito (prima «Infiacchito»)'],
    ] as const)('/browse, %s: «%s»', async (category, query, row) => {
        await mount(<ContentBrowser category={category} />);
        await type('input[type="text"]', query);
        await waitForRow('.card-title', row);
    });

    it.each([
        ['armor', 'corazza', 'Corsaletto (prima «Corazza»)'],
        ['gear', 'pozione curativa (minore)', 'Pozione Guaritrice (Minore) (prima «Pozione Curativa (Minore)»)'],
    ] as const)('negozio, scheda %s: «%s»', async (tab, query, row) => {
        await mount(<EquipmentBrowser character={createEmptyCharacter()} onClose={nop} onEquipArmor={nop} onEquipShield={nop} onEquipGear={nop} initialTab={tab} />);
        await type('input[type="text"]', query);
        expect(rows('.equipment-item-name')).toContain(row);
    });

    it('armi della scheda: «Stocco» trova la Spada da Lato', async () => {
        await mount(<WeaponsPanel character={createEmptyCharacter()} onCharacterUpdate={nop} />);
        await click('.header-btn');
        await type('.weapon-browser-modal input[type="text"], .modal-overlay input[type="text"]', 'stocco');
        expect(rows('.weapon-item-name')).toContain('Spada da Lato (prima «Stocco»)');
    });

    it('armi della scheda: «staff of» mantiene Fluid Form Staff nelle prime cinquanta voci', async () => {
        await mount(<WeaponsPanel character={createEmptyCharacter()} onCharacterUpdate={nop} />, 'en');
        await click('.header-btn');
        await type('.modal-overlay input[type="text"]', 'staff of');
        const names = rows('.weapon-item-name');
        expect(names).toHaveLength(50);
        expect(names.filter(n => n === 'Fluid Form Staff')).toHaveLength(1);
    });

    it('incantesimi della scheda: «Luce Rivelatrice» trova sia Revealing Light sia Faerie Fire', async () => {
        await mount(<SpellsPanel character={caster()} onCharacterUpdate={nop} />);
        await click('[data-testid="learn-spell"], .header-btn, .add-btn');
        const all = Array.from(document.querySelectorAll<HTMLButtonElement>('.tradition-btn'))
            .find(b => b.textContent === italian['spells.allTraditions']);
        await act(async () => { all!.click(); });
        await type('[data-testid="spell-search"]', 'Luce Rivelatrice');
        await waitForRow('.spell-item-name', 'Luminescenza (prima «Luce Rivelatrice»)');
        expect(rows('.spell-item-name')).toEqual(['Luce Rivelatrice', 'Luminescenza (prima «Luce Rivelatrice»)']);
    });

    it('incantesimi della scheda: «Ammaliamento» trova Charme', async () => {
        await mount(<SpellsPanel character={caster()} onCharacterUpdate={nop} />);
        await click('[data-testid="learn-spell"], .header-btn, .add-btn');
        await type('[data-testid="spell-search"]', 'ammaliamento');
        await waitForRow('.spell-item-name', 'Charme (prima «Ammaliamento»)');
    });

    it('rituali: «Animare Oggetto» trova il rito col nome di oggi', async () => {
        await mount(<RitualsPanel rituals={[]} onAddRitual={nop} onRemoveRitual={nop} />);
        await click('button');
        // Il nome di oggi, «Animare Oggetti», non contiene «animare oggetto»
        await type('.search-input', 'animare oggetto');
        await waitForRow('.ritual-item-name', 'Animare Oggetti (prima «Animare Oggetto»)');
    });

    it('scelta dei talenti: «Abbandono Sconsiderato»', async () => {
        await mount(<FeatBrowser onClose={nop} onSelect={nop} />);
        await type('input[type="text"], input[type="search"]', 'abbandono sconsiderato');
        await waitForRow('.item-name', 'Sfrenato Abbandono (prima «Abbandono Sconsiderato»)');
    });

    it('talenti della scheda: «Abbandono Sconsiderato»', async () => {
        await mount(<FeatsPanel character={createEmptyCharacter()} onFeatClick={nop} />);
        await click('.header-btn');
        await type('.modal-overlay input[type="text"]', 'abbandono sconsiderato');
        await waitForRow('.feat-item-name', 'Sfrenato Abbandono (prima «Abbandono Sconsiderato»)');
    });

    it('ricerca rapida del GM: «Ammaliamento» apre Charme e dice perché', async () => {
        await mount(<GMQuickLookup />);
        await type('input[type="search"]', 'ammaliamento');
        await vi.waitFor(async () => {
            await act(async () => { await Promise.resolve(); });
            const all = [...rows('.gm-quick-lookup-detail'), ...rows('.gm-quick-lookup-row-name')].join(' | ');
            expect(all).toContain('Charme');
            expect(all).toContain('(prima «Ammaliamento»)');
        }, { timeout: 5000 });
    });

    it('tesoro del GM: «stocco» trova la Spada da Lato', async () => {
        await mount(<GMTreasurePanel members={[]} onSendCoins={async () => undefined} onSendItem={async () => undefined} />);
        await type('#gm-treasure-search', 'stocco');
        expect(rows('.gm-treasure-results button')).toContain('Spada da Lato (prima «Stocco»)');
    });

    it('libro delle formule: «Pozione Curativa»', async () => {
        await mount(<CraftingPanel character={{ ...createEmptyCharacter(), level: 5 }} onCharacterUpdate={nop} />);
        await click('[data-testid="add-formula"]');
        await type('[data-testid="formula-search"]', 'pozione curativa (minore)');
        expect(rows('.crafting-formula-option strong')).toContain('Pozione Guaritrice (Minore) (prima «Pozione Curativa (Minore)»)');
    });

    it('rune dell\'arma: «Tocco Spettrale» trova il Tocco Fantasma; rune dell\'armatura: «Scivolosità» trova la Scivolosa', async () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const item = { id: sword.id, name: sword.name, bulk: 1, quantity: 1, runes: { potencyRune: 1 } } as unknown as EquippedItem;
        await mount(<WeaponOptionsModal character={createEmptyCharacter()} weapon={sword} equippedWeapon={item} onClose={nop} onSave={nop} />);
        await type('.rune-search-input', 'tocco spettrale');
        expect(rows('.rune-name')).toEqual(['Tocco Fantasma (prima «Tocco Spettrale»)']);
        const leather = getArmor().find(a => a.name === 'Leather Armor')!;
        const worn = { id: leather.id, name: leather.name, bulk: 1, quantity: 1, runes: { potencyRune: 1 } } as unknown as EquippedItem;
        await mount(<ArmorOptionsModal character={createEmptyCharacter()} armor={leather} equippedArmor={worn} onClose={nop} onSave={nop} />);
        await type('.rune-search-input', 'scivolosità');
        expect(rows('.rune-name')).toContain('Scivolosa (prima «Scivolosità»)');
    });

    it('armi della scheda: «bastone bo» trova il Bastone Bō, e la stessa voce esce in /browse e nella ricerca rapida', async () => {
        await mount(<WeaponsPanel character={createEmptyCharacter()} onCharacterUpdate={nop} />);
        await click('.header-btn');
        await type('.modal-overlay input[type="text"]', 'bastone bo');
        expect(rows('.weapon-item-name')).toContain('Bastone Bō');
        await mount(<ContentBrowser category="equipment" />);
        await type('input[type="text"]', 'bastone bo');
        expect(rows('.card-title')).toContain('Bastone Bō');
        await mount(<GMQuickLookup />);
        await type('input[type="search"]', 'bastone bo');
        await vi.waitFor(async () => {
            await act(async () => { await Promise.resolve(); });
            expect([...rows('.gm-quick-lookup-detail'), ...rows('.gm-quick-lookup-row-name')].join(' | ')).toContain('Bastone Bō');
        }, { timeout: 5000 });
    });

    it('talenti: «familiarita con le armi gnome», senza accento, nella scelta e nella scheda', async () => {
        await mount(<FeatBrowser onClose={nop} onSelect={nop} />);
        await type('input[type="text"], input[type="search"]', 'familiarita con le armi gnome');
        await vi.waitFor(async () => {
            await act(async () => { await Promise.resolve(); });
            expect(rows('.item-name').length).toBeGreaterThan(0);
        }, { timeout: 5000 });
        const [chosen] = rows('.item-name');
        expect(chosen).toMatch(/Gnom/);
        await mount(<FeatsPanel character={createEmptyCharacter()} onFeatClick={nop} />);
        await click('.header-btn');
        await type('.modal-overlay input[type="text"]', 'familiarita con le armi gnome');
        await waitForRow('.feat-item-name', chosen);
    });

    it('«familiarita», senza accento, trova tutti i 32 talenti nella scelta, nella scheda e in /browse', async () => {
        const familiar = (selector: string) => rows(selector).filter(name => name.includes('Familiarità'));
        await mount(<FeatBrowser onClose={nop} onSelect={nop} />);
        await type('input[type="text"], input[type="search"]', 'familiarita');
        expect(familiar('.item-name')).toHaveLength(32);
        await mount(<FeatsPanel character={createEmptyCharacter()} onFeatClick={nop} />);
        await click('.header-btn');
        await type('.modal-overlay input[type="text"]', 'familiarita');
        expect(familiar('.feat-item-name')).toHaveLength(32);
        await mount(<ContentBrowser category="feats" />);
        await type('input[type="text"]', 'lucidita');
        const some = rows('.card-title');
        await type('input[type="text"]', 'lucidità');
        expect(some).toEqual(rows('.card-title'));
        expect(some.length).toBeGreaterThan(0);
    });

    it('rune dell\'armatura: «resistenza all’energia» con l\'apostrofo curvo', async () => {
        const leather = getArmor().find(a => a.name === 'Leather Armor')!;
        const worn = { id: leather.id, name: leather.name, bulk: 1, quantity: 1, runes: { potencyRune: 1 } } as unknown as EquippedItem;
        await mount(<ArmorOptionsModal character={createEmptyCharacter()} armor={leather} equippedArmor={worn} onClose={nop} onSave={nop} />);
        await type('.rune-search-input', 'resistenza all’energia');
        expect(rows('.rune-name')).toEqual(["Resistenza all'Energia", "Resistenza all'Energia (Superiore)"]);
    });

    it.each(['astuto', 'demoni', 'duello'])('scelta dei talenti: con «%s» i talenti trovati solo col nome di prima vengono dopo tutti quelli di oggi', async query => {
        await mount(<FeatBrowser onClose={nop} onSelect={nop} />);
        await type('input[type="text"], input[type="search"]', query);
        await vi.waitFor(async () => {
            await act(async () => { await Promise.resolve(); });
            expect(rows('.item-name').some(name => name.includes('(prima «'))).toBe(true);
        }, { timeout: 5000 });
        const noted = rows('.item-name').map(name => name.includes('(prima «'));
        const today = noted.indexOf(true);
        expect(today).toBeGreaterThan(0);
        expect(noted.slice(today)).not.toContain(false);
    });

    it('armi della scheda: con «lam» la Lingua di Fuoco, trovata per il gruppo o un tratto, resta fra le prime cinquanta', async () => {
        await mount(<WeaponsPanel character={createEmptyCharacter()} onCharacterUpdate={nop} />, 'it');
        await click('.header-btn');
        await type('.modal-overlay input[type="text"]', 'lam');
        const names = rows('.weapon-item-name');
        expect(names).toHaveLength(50);
        expect(names.some(name => name.startsWith('Lingua di Fuoco'))).toBe(true);
    });

    it('oggetto personalizzato: «Ammaliamento» propone Charme', async () => {
        await mount(<CustomItemModal onSave={nop} onClose={nop} title="x" />);
        await type('#custom-scroll-search', 'ammaliamento');
        await waitForRow('.custom-spell-results button', 'Charme (1) (prima «Ammaliamento»)');
    });
});

describe('in inglese la ricerca resta com\'era', () => {
    it('il nome italiano di prima non trova nulla e nessuna riga ha la nota', async () => {
        await mount(<ContentBrowser category="spells" />, 'en');
        await type('input[type="text"]', 'ammaliamento');
        expect(rows('.card-title')).toEqual([]);
        await type('input[type="text"]', 'heal');
        expect(rows('.card-title')).toContain('Heal');
        expect(document.querySelector('[data-testid="former-name-note"]')).toBeNull();
    });

    it('i vecchi nomi inglesi e l\'alias della Spada da Lato si trovano come prima, senza nota', async () => {
        await mount(<WeaponsPanel character={createEmptyCharacter()} onCharacterUpdate={nop} />, 'en');
        await click('.header-btn');
        await type('.modal-overlay input[type="text"]', 'stocco');
        expect(rows('.weapon-item-name')).toContain('Rapier');
        expect(document.querySelector('[data-testid="former-name-note"]')).toBeNull();
    });
});

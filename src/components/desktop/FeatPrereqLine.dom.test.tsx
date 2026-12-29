// @vitest-environment happy-dom
/**
 * Revisione #455 (seguito del punto 6, QA ondata 3 giro 3): la riga «Prerequisiti:» con più prerequisiti è un elenco «a; b; c»: la voce in
 * seconda persona va minuscola e senza punto (Beast Gunner Dedication: «…; possiedi un'arma da fuoco bestiale …»), come nella riga arancione
 * «controlla tu: …». Con un solo prerequisito resta la frase intera («Sei morto e sei tornato come fantasma.»).
 * Tre strade: dettaglio del catalogo dei talenti (FeatBrowser), dettaglio del talento dalla scheda (FeatsPanel), Sfoglia (browseData).
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { loadContentTranslations } from '../../data/i18n';
import { createEmptyCharacter, type Character } from '../../types/character';
import { localizeMeta } from '../browse/browseData';
import { FeatsPanel } from './FeatsPanel';
import { FeatBrowser } from './FeatBrowser';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
beforeAll(async () => { await loadContentTranslations(); }, 120_000);
beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); });

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const sheet = (): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10 } as unknown as Character);
/** Le voci dopo «Prerequisiti:» */
const prereqItems = (text: string) => text.replace(/^[^:]*:\s*/, '').trim().split('; ');

const expectList = (items: string[]) => {
    expect(items).toHaveLength(3);
    expect(items[2]).toMatch(/^possiedi un/);
    expect(items[2]).not.toMatch(/\.$/);
    for (const item of items) expect(item, item).not.toMatch(/^[A-Z]|\.$/);
};

describe('banco: testi del catalogo dei talenti', () => {
    it('Pistola del Clan concede un oggetto con nome e titolo in italiano', async () => {
        const f = feat('Clan Pistol');
        await act(async () => {
            root.render(<LanguageProvider><FeatBrowser onClose={() => undefined} onSelect={() => undefined}
                characterLevel={7} allowedFeatIds={[f.id]} preSelectedFeatId={f.id} /></LanguageProvider>);
        });
        expect(container.querySelector('.granted-item-name')?.textContent).toBe('Pistola del Clan');
        expect(container.querySelector('.granted-items-section h4')?.textContent).toBe('Oggetti concessi');
    });

    it('Composizione Eterna concede Accelerato', async () => {
        const f = feat('Eternal Composition');
        await act(async () => {
            root.render(<LanguageProvider><FeatBrowser onClose={() => undefined} onSelect={() => undefined}
                characterLevel={18} allowedFeatIds={[f.id]} preSelectedFeatId={f.id} /></LanguageProvider>);
        });
        expect(container.querySelector('.granted-item-name')?.textContent).toBe('Accelerato');
    });

    it('Dedizione dell’Agente di Alkenstar mostra in italiano anche il solo avviso sull’arma', async () => {
        const character = sheet();
        character.skills = [{ name: 'deception', ability: 'cha', proficiency: 'trained' }];
        await act(async () => {
            root.render(<LanguageProvider><FeatBrowser onClose={() => undefined} onSelect={() => undefined}
                character={character} characterLevel={10} allowedFeatIds={[feat('Alkenstar Agent Dedication').id]} /></LanguageProvider>);
        });
        expect(container.querySelector('[data-testid="feat-prereq-unverifiable"]')?.getAttribute('title'))
            .toContain("addestrato in almeno un'arma da fuoco");
    });
});

describe('riga «Prerequisiti:» con più prerequisiti: voci d\'elenco', () => {
    it('catalogo dei talenti, dettaglio di Beast Gunner Dedication', async () => {
        await act(async () => {
            root.render(<LanguageProvider><FeatBrowser onClose={() => undefined} onSelect={() => undefined} character={sheet()} characterLevel={10}
                allowedFeatIds={[feat('Beast Gunner Dedication').id]} /></LanguageProvider>);
        });
        const row = container.querySelector<HTMLElement>('.browser-item');
        await act(async () => { row!.click(); });
        expectList(prereqItems(container.querySelector('.detail-prereqs:not(.detail-prereqs-warning)')?.textContent ?? ''));
    });

    it('scheda, linguetta Talenti → catalogo del pannello (FeatsPanel) → Beast Gunner Dedication', async () => {
        const f = feat('Beast Gunner Dedication');
        await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><FeatsPanel character={sheet()} onFeatClick={vi.fn()} /></DiceRollerProvider></LanguageProvider>); });
        await act(async () => { container.querySelector<HTMLElement>('.header-btn')!.click(); });
        const search = document.querySelector<HTMLInputElement>('.modal-overlay input[type="text"], .modal-overlay input[type="search"]')!;
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
        await act(async () => { setter.call(search, 'beast gunner'); search.dispatchEvent(new Event('input', { bubbles: true })); });
        const names = [f.name, f.nameIt].filter((n): n is string => !!n);
        const row = Array.from(document.querySelectorAll<HTMLElement>('.feat-list-item')).find(r => names.some(n => (r.textContent ?? '').includes(n)));
        expect(row, names.join(' / ')).toBeTruthy();
        await act(async () => { row!.click(); });
        expectList(prereqItems(document.querySelector('.prereq-list')?.textContent ?? ''));
    });

    it('Sfoglia: localizeMeta', () => {
        expectList(localizeMeta('browse.prerequisites', feat('Beast Gunner Dedication').prerequisites.join('; '), 'it').split('; '));
    });

    it('un solo prerequisito resta una frase (Ghost Dedication)', () => {
        expect(localizeMeta('browse.prerequisites', feat('Ghost Dedication').prerequisites.join('; '), 'it')).toBe('Sei morto e sei tornato come fantasma.');
    });
});

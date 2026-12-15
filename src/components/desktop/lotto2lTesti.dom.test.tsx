// @vitest-environment happy-dom
/**
 * Lotto 2L (audit testo, cause T02, T03, T16, T19 e T20): chiave tradotta nel Polimata esoterico, etichette delle icone, «PE» in italiano,
 * virgola decimale e segnaposto in metri nell'editor degli incantesimi. Le prove guardano il testo che il giocatore vede.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import { classes, getGear } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { getSpells } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../types/character';
import { getCustomSpells, resetCustomPackCache } from '../../utils/customPack';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getCraftingFormulaItems } from '../../utils/alchemicalCraftingFormulas';
import { spellAreaFromItalian, spellRangeFromItalian, localizeSpellArea, localizeSpellRange } from '../../utils/spellText';
import { ActionIcon, EquipmentIcon } from '../../utils/actionIcons';
import { EsotericPolymathModal } from './EsotericPolymathModal';
import { GMEncounterDifficulty } from './GMEncounterDifficulty';
import { CurrencyEditor } from './CurrencyEditor';
import { CraftingPanel } from './CraftingPanel';
import { EquipmentBrowser } from './EquipmentBrowser';
import { GearPanel } from './GearPanel';
import { CustomSpellEditor } from './CustomSpellEditor';

const stato = vi.hoisted(() => ({ language: 'it' as 'it' | 'en' }));
vi.mock('../../hooks/useLanguage', async importOriginal => {
    const vero = await importOriginal<Record<string, unknown>>();
    const t = (k: string) => ((stato.language === 'it' ? itDict : enDict) as Record<string, string>)[k] ?? k;
    const nome = (x: { name?: string; nameIt?: string }) => (stato.language === 'it' ? x.nameIt || x.name : x.name) ?? '';
    return {
        ...vero,
        useLanguage: () => ({ language: stato.language, t }),
        useLocalizedName: () => nome,
        useLocalizedFeatName: () => nome,
        useLocalizedDescription: () => () => '',
        useLocalizedRawDescription: () => () => '',
    };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeAll(async () => { await loadContentTranslations(); }, 60000);
beforeEach(() => {
    stato.language = 'it';
    // isolate: false: il pacchetto personalizzato ha una cache di modulo, il pannello del GM scrive nello storage
    localStorage.clear();
    resetCustomPackCache();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
    localStorage.clear();
    resetCustomPackCache();
});

const render = async (el: ReactElement) => { await act(async () => { root.render(el); }); };
const classe = (nome: string) => classes.find(c => c.name === nome)!.id;
const nuovo = (extra: Partial<Character>): Character => recalculateCharacter({ ...createEmptyCharacter(), ...extra } as Character);
const nulla = () => undefined;
const schermo = () => document.body.textContent ?? '';
const click = async (el: Element) => { await act(async () => { (el as HTMLElement).click(); }); };

describe('T02: Polimata esoterico, la riga dell’effetto è tradotta', () => {
    const apri = async () => {
        const spells = getSpells();
        const soothe = spells.find(s => s.name === 'Soothe')!;
        const fear = spells.find(s => s.name === 'Fear')!;
        const base = nuovo({ classId: classe('Bard'), level: 10, feats: [{ featId: 'esoteric-polymath', level: 2, source: 'class' }] as Character['feats'] });
        const c: Character = {
            ...base,
            spellcasting: { ...base.spellcasting!, knownSpells: [soothe.id] },
            spellbook: { ...base.spellbook, esotericPolymath: { occultSpells: [soothe.id, fear.id], manualSpells: [], dailyPreparation: null } } as Character['spellbook'],
        };
        await render(<EsotericPolymathModal isOpen onClose={nulla} character={c} onCharacterUpdate={nulla} />);
        await click(document.body.querySelectorAll('.esoteric-tab')[1]);
        return Array.from(document.body.querySelectorAll('.spell-effect')).map(e => e.textContent);
    };

    it.each([['it', itDict], ['en', enDict]] as const)('%s: due frasi, mai la chiave', async (lingua, dict) => {
        stato.language = lingua;
        const frasi = await apri();
        expect(new Set(frasi)).toEqual(new Set([
            (dict as Record<string, string>)['esotericPolymath.inRepertoire'],
            (dict as Record<string, string>)['esotericPolymath.notInRepertoire'],
        ]));
    });
});

describe('T03: etichette delle icone di azione e di equipaggiamento', () => {
    const etichette = () => Array.from(container.querySelectorAll('svg')).map(s => s.getAttribute('aria-label'));

    it.each([
        ['it', ['1 Azione', '2 Azioni', '3 Azioni', 'Azione Gratuita', 'Reazione']],
        ['en', ['1 Action', '2 Actions', '3 Actions', 'Free Action', 'Reaction']],
    ] as const)('%s: il costo si legge a parole', async (lingua, attese) => {
        stato.language = lingua;
        await render(<>{(['1', '2', '3', 'free', 'reaction'] as const).map(c => <ActionIcon key={c} cost={c} />)}</>);
        expect(etichette()).toEqual([...attese]);
    });

    it.each([['it', 'Durezza'], ['en', 'Hardness']] as const)('%s: solo la durezza ha un nome (sta davanti a un numero nudo)', async (lingua, durezza) => {
        stato.language = lingua;
        await render(<>{(['armor', 'shield', 'shieldHardness', 'shieldHealth'] as const).map(c => <EquipmentIcon key={c} type={c} />)}</>);
        expect(etichette()).toEqual([null, null, durezza, null]);
        const svg = Array.from(container.querySelectorAll('svg'));
        expect(svg.map(s => s.getAttribute('aria-hidden'))).toEqual(['true', 'true', null, 'true']);
    });
});

describe('T16: «PE» in italiano, «XP» in inglese', () => {
    it('nessuna stringa italiana dice «XP»', () => {
        expect(Object.entries(itDict as Record<string, string>).filter(([, v]) => /\bXP\b/.test(v)).map(([k]) => k)).toEqual([]);
    });

    it.each([['it', 'PE', 'XP'], ['en', 'XP', 'PE']] as const)('%s: riassunto e riga del pericolo usano «%s»', async (lingua, sigla, altra) => {
        stato.language = lingua;
        await render(<GMEncounterDifficulty entries={[]} memberLevels={[3, 3, 3, 3]} levelOf={() => undefined} />);
        const livello = document.body.querySelector<HTMLInputElement>('.gm-encounter-hazard-form input')!;
        await act(async () => {
            const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(livello), 'value')!.set!;
            set.call(livello, '3');
            livello.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await act(async () => { document.body.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
        expect(document.body.querySelector('.gm-encounter-hazard-meta')!.textContent).toMatch(new RegExp(`· 8 ${sigla}$`));
        expect(document.body.querySelector('.gm-encounter-result')!.textContent).toContain(`8 ${sigla}`);
        expect(schermo()).not.toMatch(new RegExp(`\\b${altra}\\b`));
    });
});

describe('T19: virgola decimale in italiano', () => {
    const monete = { pp: 1, gp: 2, sp: 5, cp: 0 };

    it.each([['it', '12,50'], ['en', '12.50']] as const)('%s: totale delle monete', async (lingua, atteso) => {
        stato.language = lingua;
        await render(<CurrencyEditor currency={monete} onChange={nulla} />);
        expect(document.body.querySelector('.currency-total')!.textContent).toContain(atteso);
    });

    it.each([['it', ','], ['en', '.']] as const)('%s: prezzo di una formula', async (lingua, separatore) => {
        stato.language = lingua;
        const oggetto = getCraftingFormulaItems().find(i => !Number.isInteger(i.priceGp) && i.priceGp > 0)!;
        await render(<CraftingPanel character={nuovo({ classId: classe('Fighter'), level: 20, formulas: [oggetto.id] })} onCharacterUpdate={nulla} />);
        expect(schermo()).toContain(oggetto.priceGp.toFixed(2).replace('.', separatore));
    });

    const leggero = () => getGear().find(g => g.bulk === 0.1 && !Number.isInteger(g.priceGp) && g.priceGp > 0)!;

    it.each([['it', '0,'], ['en', '0.']] as const)('%s: prezzo nel dettaglio dell’inventario', async (lingua, inizio) => {
        stato.language = lingua;
        const oggetto = getGear().find(g => g.priceGp > 0 && g.priceGp < 1)!;
        const voce = { id: oggetto.id, instanceId: 'x1', name: oggetto.name, bulk: oggetto.bulk } as EquippedItem;
        await render(<GearPanel character={nuovo({ classId: classe('Fighter'), level: 5, equipment: [voce] })} onAddGear={nulla} onCharacterUpdate={nulla} />);
        await click(document.body.querySelector('.gear-item .gear-item-name, .gear-item .item-name, .gear-item')!);
        const prezzo = document.body.querySelector('.item-price')!.textContent!;
        expect(prezzo).toContain(String(oggetto.priceGp).replace('.', lingua === 'it' ? ',' : '.'));
        expect(prezzo).toContain(inizio);
    });

    it('catalogo: l’ingombro leggero si scrive «L», non 0.1', async () => {
        const oggetto = leggero();
        await render(<EquipmentBrowser onClose={nulla} onEquipArmor={nulla} onEquipShield={nulla} onEquipGear={nulla} character={nuovo({ level: 20 })} initialTab="gear" />);
        const cerca = document.body.querySelector<HTMLInputElement>('input[type="text"]')!;
        await act(async () => {
            const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(cerca), 'value')!.set!;
            set.call(cerca, oggetto.nameIt || oggetto.name);
            cerca.dispatchEvent(new Event('input', { bubbles: true }));
        });
        const riga = Array.from(document.body.querySelectorAll('.equipment-list-item'))
            .find(r => r.querySelector('.equipment-item-name')!.textContent === (oggetto.nameIt || oggetto.name))!;
        await click(riga);
        const caselle = Array.from(document.body.querySelectorAll('.stat-box'))
            .map(b => [b.querySelector('label')!.textContent, b.querySelector('span')!.textContent]);
        expect(caselle.find(([etichetta]) => etichetta === itDict['browse.bulk'])![1]).toBe('L');
    });
});

describe('T20: editor degli incantesimi personalizzati in metri', () => {
    const apriNuovo = async () => {
        await render(<CustomSpellEditor />);
        await click(document.body.querySelector('.cpm-toolbar button')!);
        return () => Array.from(document.body.querySelectorAll('input')).map(i => i.getAttribute('placeholder')).filter(Boolean);
    };

    it.each([
        ['it', ['9 m', 'esplosione di 6 m', '1 minuto']],
        ['en', ['30 feet', '20-foot burst', '1 minute']],
    ] as const)('%s: segnaposto', async (lingua, attesi) => {
        stato.language = lingua;
        const segnaposto = await apriNuovo();
        expect(segnaposto()).toEqual(expect.arrayContaining([...attesi]));
    });

    const scrivi = async (campo: HTMLInputElement, testo: string) => {
        await act(async () => {
            const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(campo), 'value')!.set!;
            set.call(campo, testo);
            campo.dispatchEvent(new Event('input', { bubbles: true }));
        });
    };
    const campo = (chiave: string) => document.body.querySelector<HTMLInputElement>(`input[aria-label="${itDict[chiave as keyof typeof itDict]}"]`)!;

    it('salvato con i metri: nei dati restano i piedi, e riaprendo si rilegge in metri', async () => {
        await apriNuovo();
        await scrivi(campo('customPackUi.name'), 'Prova');
        await scrivi(campo('customSpellUi.range'), '36 m');
        await scrivi(campo('customSpellUi.area'), 'esplosione di 6 m');
        await click(Array.from(document.body.querySelectorAll('button')).find(b => b.textContent!.trim() === itDict['customPackUi.save'])!);
        expect(getCustomSpells().map(s => [s.range, s.area])).toEqual([['120 feet', '20-foot burst']]);
        await click(Array.from(document.body.querySelectorAll('button')).find(b => b.textContent === itDict['customPackUi.edit'])!);
        expect([campo('customSpellUi.range').value, campo('customSpellUi.area').value]).toEqual(['36 m', 'esplosione di 6 m']);
    });

    it('ciò che si scrive come nel segnaposto si salva nella forma che le regole leggono', () => {
        expect(spellRangeFromItalian('9 m')).toBe('30 feet');
        expect(spellRangeFromItalian('1,5 metri')).toBe('5 feet');
        expect(spellAreaFromItalian('esplosione di 6 m')).toBe('20-foot burst');
        expect(spellAreaFromItalian('Cono di 4,5 m')).toBe('15-foot cone');
        expect(spellAreaFromItalian('emanazione di 3 m')).toBe('10-foot emanation');
        expect(spellAreaFromItalian('linea di 18 m')).toBe('60-foot line');
    });

    it('il resto del testo non si tocca: inglese, parole, misure che non sono multipli di 1,5 m', () => {
        for (const x of ['30 feet', 'touch', 'contatto', '10 m', '', '9 m o vedi testo']) expect(spellRangeFromItalian(x)).toBe(x);
        for (const x of ['20-foot burst', 'esplosione di 10 m', 'nube di 6 m', 'vedi testo', '']) expect(spellAreaFromItalian(x)).toBe(x);
    });

    it('riscritto in italiano e riletto, il valore salvato è lo stesso', () => {
        for (const r of ['30 feet', '120 feet']) expect(spellRangeFromItalian(localizeSpellRange(r, 'it'))).toBe(r);
        for (const a of ['20-foot burst', '60-foot line', '15-foot cone']) expect(spellAreaFromItalian(localizeSpellArea(a, 'it'))).toBe(a);
    });
});

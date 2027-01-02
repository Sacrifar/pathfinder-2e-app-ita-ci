import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import type { Member } from '../../services/gmSession';
import { CUSTOM_ITEM_ID_PREFIX } from '../../utils/customItems';
import { loadTreasureLedger } from '../../utils/treasure';
import { GMTreasurePanel } from './GMTreasurePanel';

/* Tesoro del GM: monete (a testa / dividi), oggetto assegnato, riepilogo col GM Core. Servizi finti: nessun Firestore. */
let lang: 'it' | 'en' = 'it';
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => (lang === 'it' ? itDict : enDict)[key as keyof typeof itDict] ?? key, language: lang }),
}));

let root: FakeRoot;
const store = new Map<string, string>();
beforeEach(() => {
    lang = 'it';
    store.clear();
    // Con `stubGlobal`, non assegnato: resterebbe nel processo, e i file dopo ci salverebbero il loro Pacchetto personale (nomiInglesi.test.ts rosso)
    vi.stubGlobal('localStorage', {
        getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); },
    });
});
afterEach(async () => {
    await act(async () => { await Promise.resolve(); });
    root?.unmount();
});

const member = (uid: string, characterName: string): Member => ({ uid, rollerName: `Utente ${uid}`, characterName, characterId: uid, connected: true } as Member);
const members = [member('a', 'Aria'), member('b', 'Borin'), member('c', 'Ciro')];

const byId = (id: string) => root.find('input').concat(root.find('select')).find(node => root.props(node).id === id)!;
const change = (node: FakeNode, value: string) => act(() => { (root.props(node).onChange as (ev: unknown) => void)({ target: { value } }); });
const buttonByText = (text: string) => root.find('button').find(node => node.textContent === text || node.childNodes.some(c => c.textContent === text))!;
const click = (node: FakeNode) => act(async () => { await (root.props(node).onClick as () => Promise<void>)(); });
const planText = () => root.text();

function mount(extra: Partial<React.ComponentProps<typeof GMTreasurePanel>> = {}) {
    const handlers = { onSendCoins: vi.fn(async () => undefined), onSendItem: vi.fn(async () => undefined) };
    root = mountFake();
    root.render(<GMTreasurePanel sessionCode="ABCD1234" members={members} {...handlers} {...extra} />);
    return handlers;
}

describe('GMTreasurePanel', () => {
    it('B2005: il numero degli omonimi non collide con un nome già numerato', () => {
        const group = [member('uno', 'Kyra'), member('due', 'Kyra'), member('tre', 'Kyra #1')].map(m => ({ ...m, rollerName: '' }));
        mount({ members: group });
        const options = root.find('option').filter(o => group.some(m => root.props(o).value === m.uid));
        expect(new Set(options.map(o => o.textContent)).size).toBe(3);
    });

    it.each(['it', 'en'] as const)('B2005: stessi nomi per monete, oggetti e riepilogo in %s', async language => {
        lang = language;
        const player = lang === 'it' ? 'Giocatore' : 'Player';
        const roster = [
            { ...member('primo', ''), rollerName: 'primo', connected: false },
            { ...member('secondo', ' '), rollerName: 'old@example.test' },
            { ...member('terzo', 'Kyra'), rollerName: 'Kyra' },
            { ...member('quarto', 'Kyra'), rollerName: 'Anna' },
        ];
        const h = mount({ roster, members: roster.slice(1) });
        expect(root.text()).not.toContain('@');
        const options = root.find('option').filter(o => roster.some(m => root.props(o).value === m.uid));
        expect(options.map(o => o.textContent)).toEqual([`${player} #2`, 'Kyra #1', 'Kyra #2 (Anna)']);
        change(byId('gm-treasure-gp'), '1');
        await click(buttonByText((lang === 'it' ? itDict : enDict)['gm.treasure.sendCoins']));
        expect(h.onSendCoins).toHaveBeenCalledOnce();
        expect(loadTreasureLedger('ABCD1234')[0].recipients).toEqual([`${player} #2`, 'Kyra #1', 'Kyra #2']);
    });

    it('due lotti costano 2 ma e inviano venti frecce in un solo dono', async () => {
        lang = 'en';
        const h = mount();
        change(byId('gm-treasure-search'), 'Arrows');
        await click(buttonByText('Arrows'));
        change(byId('gm-treasure-quantity'), '2');
        expect(planText()).toContain('Quantity × 10 = 20');
        change(byId('gm-treasure-target'), 'a');
        await click(buttonByText(enDict['gm.giveItem']));
        expect(h.onSendItem).toHaveBeenCalledTimes(1);
        expect(h.onSendItem).toHaveBeenCalledWith('a', expect.objectContaining({ name: 'Arrows', quantity: 20 }), expect.any(String));
        expect(loadTreasureLedger('ABCD1234')).toMatchObject([{ label: 'Arrows ×20', valueCp: 20 }]);
        expect(root.find('p').find(n => root.props(n)['data-testid'] === 'gm-treasure-given')!.textContent).toContain('0.2');
    });

    it('«dividi»: 10 mo fra 3 giocatori = 333 mr a testa, resto 1 mr spiegato; la consegna usa un solo id e parti uguali', async () => {
        const h = mount();
        change(byId('gm-treasure-gp'), '10');
        const split = root.find('input').find(node => root.props(node).name === 'gm-treasure-mode' && root.props(node).checked === false)!;
        act(() => { (root.props(split).onChange as () => void)(); });
        expect(planText()).toContain(`${itDict['gm.treasure.remainder']}: 1 mr`);
        expect(planText()).toContain(itDict['gm.treasure.remainderHelp']);
        await click(buttonByText(itDict['gm.treasure.sendCoins']));
        expect(h.onSendCoins).toHaveBeenCalledTimes(1);
        const shares = (h.onSendCoins.mock.calls[0] as unknown as [Array<{ uid: string; copper: number; saleId: string }>])[0];
        expect(shares.map(s => ({ uid: s.uid, copper: s.copper }))).toEqual([{ uid: 'a', copper: 333 }, { uid: 'b', copper: 333 }, { uid: 'c', copper: 333 }]);
        shares.forEach(s => expect(s.saleId).toMatch(/^[A-Za-z0-9-]{8,64}$/));
        expect(new Set(shares.map(s => s.saleId)).size).toBe(3);
        // consegnato: il riepilogo conta 9,99 mo
        expect(root.text()).toContain(itDict['gm.treasure.coinsSent']);
        expect(root.find('p').find(n => root.props(n)['data-testid'] === 'gm-treasure-given')!.textContent).toContain('9,99');
    });

    it('«a testa» con un solo destinatario deselezionato: l\'importo intero va ai due scelti', async () => {
        const h = mount();
        change(byId('gm-treasure-sp'), '5');
        const checkboxes = root.find('input').filter(node => root.props(node).type === 'checkbox');
        act(() => { (root.props(checkboxes[2]).onChange as (ev: unknown) => void)({ target: { checked: false } }); });
        await click(buttonByText(itDict['gm.treasure.sendCoins']));
        const shares = (h.onSendCoins.mock.calls[0] as unknown as [Array<{ uid: string; copper: number }>])[0];
        expect(shares.map(s => ({ uid: s.uid, copper: s.copper }))).toEqual([{ uid: 'a', copper: 50 }, { uid: 'b', copper: 50 }]);
    });

    it('senza importo o senza sessione il pulsante delle monete è spento; un errore non scrive nel riepilogo e mostra l\'avviso', async () => {
        mount();
        expect(root.props(buttonByText(itDict['gm.treasure.sendCoins'])).disabled).toBe(true);
        root.unmount();
        const failing = mount({ onSendCoins: vi.fn(async () => { throw new Error('permission-denied'); }) });
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        change(byId('gm-treasure-gp'), '3');
        await click(buttonByText(itDict['gm.treasure.sendCoins']));
        expect(failing.onSendCoins).toBeDefined();
        expect(root.text()).toContain(itDict['gm.treasure.sendError']);
        expect(root.find('p').find(n => root.props(n)['data-testid'] === 'gm-treasure-given')!.textContent).toContain('0');
        errorSpy.mockRestore();
        root.unmount();
        mount({ sessionCode: undefined });
        expect(root.text()).toContain(itDict['gm.treasure.noSession']);
    });

    it('ritentativo dopo un errore: stessi id per chi resta, anche se un destinatario esce e il pannello si rimonta; confermato, id nuovi', async () => {
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const onSendCoins = vi.fn<(shares: Array<{ uid: string; saleId: string }>) => Promise<void>>().mockRejectedValueOnce(new Error('timeout')).mockResolvedValue(undefined);
        mount({ onSendCoins: onSendCoins as never });
        change(byId('gm-treasure-gp'), '3');
        await click(buttonByText(itDict['gm.treasure.sendCoins']));
        expect(root.text()).toContain(itDict['gm.treasure.sendError']);
        const firstIds = Object.fromEntries(onSendCoins.mock.calls[0][0].map(s => [s.uid, s.saleId]));
        root.unmount();
        // pannello rimontato, Ciro è uscito
        mount({ onSendCoins: onSendCoins as never, members: members.slice(0, 2) });
        change(byId('gm-treasure-gp'), '3');
        await click(buttonByText(itDict['gm.treasure.sendCoins']));
        const retryIds = Object.fromEntries(onSendCoins.mock.calls[1][0].map(s => [s.uid, s.saleId]));
        expect(retryIds.a).toBe(firstIds.a);
        expect(retryIds.b).toBe(firstIds.b);
        // confermato: un nuovo invio identico è una consegna nuova
        change(byId('gm-treasure-gp'), '3');
        await click(buttonByText(itDict['gm.treasure.sendCoins']));
        expect(onSendCoins.mock.calls[2][0][0].saleId).not.toBe(firstIds.a);
        errorSpy.mockRestore();
    });

    it('oggetto: rinvio dopo un errore = stesso id di dono (anche a pannello rimontato); confermato, id nuovo', async () => {
        store.set('pf2e-gm-item-library', JSON.stringify([{ id: 'lib1', item: { id: `${CUSTOM_ITEM_ID_PREFIX}x1`, name: 'Amuleto', bulk: 0.1, custom: { priceGp: 1 } }, createdAt: 1, updatedAt: 1 }]));
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const onSendItem = vi.fn<(uid: string, item: unknown, giftId: string) => Promise<void>>().mockRejectedValueOnce(new Error('timeout')).mockResolvedValue(undefined);
        const send = async () => {
            mount({ onSendItem: onSendItem as never });
            change(byId('gm-treasure-library'), 'lib1');
            change(byId('gm-treasure-target'), 'a');
            await click(buttonByText(itDict['gm.giveItem']));
            root.unmount();
        };
        await send();
        await send();
        await send();
        const ids = onSendItem.mock.calls.map(call => call[2]);
        expect(ids[1]).toBe(ids[0]);
        expect(ids[2]).not.toBe(ids[0]);
        errorSpy.mockRestore();
    });

    it('QA n258 basso 15: con un solo giocatore il previsto dice «1 giocatore»', () => {
        mount();
        change(byId('gm-treasure-players'), '1');
        const expected = root.find('p').find(n => root.props(n)['data-testid'] === 'gm-treasure-expected')!.textContent;
        expect(expected).toContain('1 giocatore)');
    });

    it('riepilogo: livello e giocatori cambiano il previsto; livello 3 a 3 giocatori = 500 − 30 = 470 mo; «Azzera il registro» svuota', async () => {
        mount();
        change(byId('gm-treasure-level'), '3');
        const expected = root.find('p').find(n => root.props(n)['data-testid'] === 'gm-treasure-expected')!.textContent;
        expect(expected).toContain('470');
        expect(expected).toContain(`3 ${itDict['gm.treasure.playersShort']}`);
        expect(root.text()).toContain(itDict['gm.treasure.tableNote']);
        // nessun avviso «da ricontrollare»: la tabella è verificata
        expect(root.text()).not.toContain('ricontrollare sul manuale');
        // il registro è per livello: un dono fatto al livello 3 non conta al livello 4
        change(byId('gm-treasure-gp'), '10');
        await click(buttonByText(itDict['gm.treasure.sendCoins']));
        const given = () => root.find('p').find(n => root.props(n)['data-testid'] === 'gm-treasure-given')!.textContent;
        expect(given()).toContain('30');
        change(byId('gm-treasure-level'), '4');
        expect(given()).not.toContain('30');
        change(byId('gm-treasure-level'), '3');
        await click(buttonByText(itDict['gm.treasure.resetLedger']));
        expect(given()).toContain(': 0 ');
    });

    it('oggetto: senza scelta il pulsante è spento; con la libreria del GM l\'oggetto arriva al giocatore scelto e il suo prezzo entra nel riepilogo', async () => {
        const priced = (priceGp: number) => JSON.stringify([{ id: 'lib1', item: { id: `${CUSTOM_ITEM_ID_PREFIX}x1`, name: 'Amuleto del GM', bulk: 0.1, custom: { priceGp } }, createdAt: 1, updatedAt: 1 }]);
        store.set('pf2e-gm-item-library', priced(5));
        const h = mount();
        expect(root.props(buttonByText(itDict['gm.giveItem'])).disabled).toBe(true);
        change(byId('gm-treasure-library'), 'lib1');
        change(byId('gm-treasure-quantity'), '2');
        change(byId('gm-treasure-target'), 'b');
        await click(buttonByText(itDict['gm.giveItem']));
        expect(h.onSendItem).toHaveBeenCalledTimes(1);
        const [uid, item, giftId] = h.onSendItem.mock.calls[0] as unknown as [string, { name: string; quantity: number }, string];
        expect(uid).toBe('b');
        expect(giftId).toMatch(/^gm-item-[A-Za-z0-9-]{8,64}$/);
        expect(item).toMatchObject({ name: 'Amuleto del GM', quantity: 2 });
        // 2 × 5 mo = 10 mo contati; un oggetto senza prezzo conta 0 e viene segnalato
        expect(root.find('p').find(n => root.props(n)['data-testid'] === 'gm-treasure-given')!.textContent).toContain('10');
        root.unmount();
        store.set('pf2e-gm-item-library', priced(0));
        store.delete('pf2e-gm-treasure-ABCD1234');
        mount();
        change(byId('gm-treasure-library'), 'lib1');
        change(byId('gm-treasure-target'), 'a');
        await click(buttonByText(itDict['gm.giveItem']));
        expect(root.text()).toContain(itDict['gm.treasure.unpriced'].replace('{n}', '1'));
    });

    it('prezzi con decimali (seguito QA8-9): oggetto da 1,5 mo e monete digitate con punto o virgola; il riepilogo scrive la virgola in italiano e il punto in inglese', async () => {
        const priced = JSON.stringify([{ id: 'lib1', item: { id: `${CUSTOM_ITEM_ID_PREFIX}x1`, name: 'Amuleto del GM', bulk: 0.1, custom: { priceGp: 1.5 } }, createdAt: 1, updatedAt: 1 }]);
        const given = () => root.find('p').find(n => root.props(n)['data-testid'] === 'gm-treasure-given')!.textContent;
        for (const [language, expected] of [['it', '1,5'], ['en', '1.5']] as const) {
            lang = language;
            store.clear();
            store.set('pf2e-gm-item-library', priced);
            mount();
            change(byId('gm-treasure-library'), 'lib1');
            change(byId('gm-treasure-target'), 'a');
            await click(buttonByText((lang === 'it' ? itDict : enDict)['gm.giveItem']));
            expect(given()).toContain(`: ${expected} `);
            expect(given()).not.toContain(language === 'it' ? '1.5' : '1,5');
            root.unmount();
        }
        lang = 'it';
        store.clear();
        mount();
        // «1,5» e «1.5» nel campo mo: stessa lettura (le monete sono intere: 1 mo, il decimale non si trasforma in 5 ma)
        for (const typed of ['1,5', '1.5']) {
            change(byId('gm-treasure-gp'), typed);
            expect(planText()).toContain(`${itDict['gm.treasure.each']}: 1 mo`);
        }
        root.unmount();
    });

    it('niente pulsanti con testo nascosto o campi senza etichetta: ogni input ha un id e una label; testi IT/EN completi', () => {
        mount();
        const labels = root.find('label').map(node => root.props(node).htmlFor).filter(Boolean);
        for (const id of ['gm-treasure-pp', 'gm-treasure-gp', 'gm-treasure-sp', 'gm-treasure-cp', 'gm-treasure-search', 'gm-treasure-quantity', 'gm-treasure-target', 'gm-treasure-level', 'gm-treasure-players']) {
            expect(labels).toContain(id);
        }
        const keys = Object.keys(itDict).filter(k => k.startsWith('gm.treasure.') || k === 'gm.tabTreasure');
        expect(keys.length).toBeGreaterThan(25);
        for (const key of keys) expect(enDict[key as keyof typeof enDict], key).toBeTruthy();
    });
});

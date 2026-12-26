// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getWeapons } from '../../data/pf2e-loader';
import { _resetCharacterStorageForTests } from '../../utils/characterStorage';
import { getInventoryEntryOptions, getInventoryItemName } from '../../utils/inventoryData';
import { LanguageProvider } from '../../hooks/useLanguage';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem } from '../../types';
import { GearSellSection } from './GearSellSection';

vi.mock('../../services/gmSession', () => ({
    MAX_COIN_GIFT_RECIPIENTS: 5, activeSession: () => null, sendSessionCoinGifts: vi.fn(), watchMembers: () => () => undefined,
}));

const sword = () => getWeapons().find(w => w.name === 'Longsword')!;
const entry = (instanceId: string, extra: object = {}) => ({ id: sword().id, instanceId, name: 'Longsword', bulk: 1, ...extra }) as unknown as EquippedItem;

let root: FakeRoot | null = null;
beforeEach(() => {
    vi.stubGlobal('confirm', () => true);
    // «Vendi» rilegge il personaggio salvato: serve una pagina vera (happy-dom), non un `window` a meta'
    localStorage.setItem('pf2e-language', 'it');
});
afterEach(() => { root?.unmount(); root = null; vi.unstubAllGlobals(); localStorage.clear(); _resetCharacterStorageForTests(); });

const text = (n: FakeNode): string => (n.childNodes.length ? n.childNodes.map(text).join('') : n.nodeValue ?? n.textContent ?? '');

describe('nomi delle armi nello zaino e nella vendita (QA n258)', () => {
    it('la riga porta le rune e le copie identiche sono numerate', () => {
        const runed = entry('a', { runes: { potencyRune: 1 } });
        expect(getInventoryItemName(runed, 'it')).toBe(`${sword().nameIt} +1`);
        expect(getInventoryEntryOptions([runed, entry('b'), entry('c')], 'it').map(o => o.label))
            .toEqual([`${sword().nameIt} +1`, sword().nameIt, `${sword().nameIt} · 2`]);
    });

    it('il menu di vendita numera le copie e dopo una vendita sola dice «Venduto 1 oggetto»', () => {
        const character = { ...createEmptyCharacter(), equipment: [entry('a'), entry('b')] } as Character;
        const r = mountFake();
        root = r;
        r.render(<LanguageProvider><GearSellSection character={character} onCharacterUpdate={() => undefined} getItemName={item => item.name} /></LanguageProvider>);
        const click = (cls: string) => act(() => { (r.props(r.find('button').find(b => String(r.props(b).className).includes(cls) && !r.props(b).disabled)!).onClick as () => void)(); });
        click('gear-sell-toggle');
        expect(r.find('option').map(text)).toEqual(expect.arrayContaining([sword().nameIt, `${sword().nameIt} · 2`]));
        act(() => { (r.props(r.find('select')[0]).onChange as (e: unknown) => void)({ target: { value: 'b' } }); });
        click('btn-secondary');
        click('btn-primary');
        expect(r.find('div').filter(d => r.props(d).role === 'status').map(text)).toEqual([expect.stringMatching(/^Venduto 1 oggetto per /)]);
    });
});

// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { createEmptyCharacter } from '../../types';
import type { Character, CharacterFeat } from '../../types';
import { ancestries, classes } from '../../data';
import { getFeats } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { _resetCharacterStorageForTests } from '../../utils/characterStorage';
import * as sessionSale from '../../services/sessionSale';
import { GearSellSection } from './GearSellSection';

/* Vendita di una voce concessa da un talento: chiede conferma («non ti verrà ridata»); annullando non si vende nulla. Serve una pagina vera (happy-dom): «Vendi» rilegge il personaggio salvato. */
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => (key === 'grantedItem.confirmSell' ? 'SELL {items}' : key), language: 'en' }),
    useLocalizedName: () => (entity: { name: string }) => entity.name,
}));
vi.mock('../../services/gmSession', () => ({
    MAX_COIN_GIFT_RECIPIENTS: 5, activeSession: () => null, sendSessionCoinGifts: vi.fn(), watchMembers: () => () => undefined,
}));

let root: FakeRoot;
let character: Character;
beforeAll(() => {
    const feat = getFeats().find(f => f.name === 'Clan Pistol')!;
    const cf: CharacterFeat = { featId: feat.id, level: 1, source: 'ancestry', slotType: 'ancestry' };
    character = recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 1, ancestryId: ancestries.find(a => a.name === 'Dwarf')!.id, feats: [cf],
    } as Character);
}, 60_000);
afterEach(() => { root?.unmount(); vi.unstubAllGlobals(); _resetCharacterStorageForTests(); });

const click = (node: FakeNode) => act(() => { (root.props(node).onClick as () => void)(); });
const byClass = (tag: string, cls: string) => root.find(tag).find(node => String(root.props(node).className ?? '').split(' ').includes(cls))!;

/** Apre la sezione, mette in vendita la voce e preme «Vendi» con il `confirm` indicato; restituisce le chiamate al gestore. */
function sellPistol(c: Character, answer: boolean) {
    const confirmFn = vi.fn((_message: string) => answer);
    vi.stubGlobal('confirm', confirmFn);
    const onCharacterUpdate = vi.fn();
    root = mountFake();
    root.render(<GearSellSection character={c} onCharacterUpdate={onCharacterUpdate} getItemName={item => item.name} />);
    click(byClass('button', 'gear-sell-toggle'));
    const pistol = c.equipment.find(e => e.name === 'Clan Pistol')!;
    act(() => { (root.props(root.find('select')[0]).onChange as (ev: unknown) => void)({ target: { value: pistol.instanceId } }); });
    click(root.find('button').find(b => String(root.props(b).className ?? '').includes('btn-secondary') && root.props(b).disabled === false)!);
    click(byClass('button', 'btn-primary'));
    return { confirmFn, onCharacterUpdate };
}

describe('vendita di una voce concessa', () => {
    it('esclude la copia sospesa dal menu e mantiene vendibile una seconda copia', () => {
        const pistol = character.equipment.find(e => e.name === 'Clan Pistol')!;
        const equipment = [{ ...pistol, grantedInactive: true }, { ...pistol, grantedBy: undefined, instanceId: 'manual' }];
        root = mountFake();
        root.render(<GearSellSection character={{ ...character, equipment }} onCharacterUpdate={vi.fn()} getItemName={item => item.name} />);
        click(byClass('button', 'gear-sell-toggle'));
        const options = root.find('option').map(node => root.props(node).value);
        expect(options).toContain('manual');
        expect(options).not.toContain(pistol.instanceId);
    });

    it('blocca anche una vendita locale preparata su una scheda ormai superata', () => {
        const latest = { ...character, equipment: character.equipment.map(e => ({ ...e, grantedInactive: true })) };
        const read = vi.spyOn(sessionSale, 'saleCharacter').mockReturnValue(latest);
        try {
            expect(sellPistol(character, true).onCharacterUpdate).not.toHaveBeenCalled();
        } finally {
            read.mockRestore();
        }
    });

    it('chiede conferma e, se l\'utente annulla, non vende', () => {
        expect(character.equipment.some(e => e.name === 'Clan Pistol' && e.grantedBy)).toBe(true);
        const { confirmFn, onCharacterUpdate } = sellPistol(character, false);
        expect(confirmFn).toHaveBeenCalledTimes(1);
        expect(confirmFn.mock.calls[0]![0]).toContain('Clan Pistol');
        expect(onCharacterUpdate).not.toHaveBeenCalled();
    });

    it('confermando, la voce viene venduta (esce dall\'inventario)', () => {
        const { confirmFn, onCharacterUpdate } = sellPistol(character, true);
        expect(confirmFn).toHaveBeenCalledTimes(1);
        expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
        const sold = onCharacterUpdate.mock.calls[0]![0] as Character;
        expect(sold.equipment.some(e => e.name === 'Clan Pistol')).toBe(false);
    });

    it('seguito QA8-9: una voce con un materiale senza prezzo indicato dice che il totale non lo conta; senza materiale (o con uno col prezzo) niente nota', () => {
        const withMaterial = (material?: string) => ({
            ...character,
            equipment: character.equipment.map(e => (e.name === 'Clan Pistol' ? { ...e, grantedBy: undefined, customization: material ? { material } : undefined } : e)),
        }) as Character;
        const noteShown = (c: Character) => {
            root = mountFake();
            root.render(<GearSellSection character={c} onCharacterUpdate={vi.fn()} getItemName={item => item.name} />);
            click(byClass('button', 'gear-sell-toggle'));
            const pistol = c.equipment.find(e => e.name === 'Clan Pistol')!;
            act(() => { (root.props(root.find('select')[0]).onChange as (ev: unknown) => void)({ target: { value: pistol.instanceId } }); });
            click(root.find('button').find(b => String(root.props(b).className ?? '').includes('btn-secondary') && root.props(b).disabled === false)!);
            const shown = root.text().includes('gear.sell.materialUnlisted');
            root.unmount();
            return shown;
        };
        expect(noteShown(withMaterial('sovereignSteel'))).toBe(true);
        expect(noteShown(withMaterial('silver'))).toBe(false);
        expect(noteShown(withMaterial())).toBe(false);
    });

    it('una voce non concessa si vende senza conferma', () => {
        const plain = { ...character, equipment: character.equipment.map(e => (e.name === 'Clan Pistol' ? { ...e, grantedBy: undefined } : e)) };
        const { confirmFn, onCharacterUpdate } = sellPistol(plain, false);
        expect(confirmFn).not.toHaveBeenCalled();
        expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
    });
});

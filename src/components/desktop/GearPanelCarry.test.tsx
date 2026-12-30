import { afterEach, describe, it, expect, vi } from 'vitest';
import { act } from 'react';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem } from '../../types';
import { classes } from '../../data';
import { en } from '../../i18n/en';
import { createElement, mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { LanguageProvider } from '../../hooks/useLanguage';
import { GearPanel } from './GearPanel';


// D01 / B3 / B5 (test DOM): il selettore di posizione sul dettaglio dello Scudo da Lancio (desktop, touchControls spento) e il trascinamento
// di un oggetto investito, che deve restare in «Indossato» con l'avviso.
const fighter = classes.find(c => c.name === 'Fighter')!;
const character = (equipment: EquippedItem[]): Character => ({ ...createEmptyCharacter(), classId: fighter.id, level: 5, equipment } as Character);
const ring = { id: 'x-ring', instanceId: 'ring1', name: 'Test Ring', bulk: 0, invested: true, custom: { name: 'Test Ring' } } as unknown as EquippedItem;

describe('GearPanel: posizione dell\'oggetto', () => {
    let root: FakeRoot | undefined;
    afterEach(() => { root?.unmount(); root = undefined; vi.unstubAllGlobals(); });

    const mount = (equipment: EquippedItem[], onCharacterUpdate = vi.fn()) => {
        vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined });
        root = mountFake();
        root.render(createElement(LanguageProvider, null, createElement(GearPanel, { character: character(equipment), onAddGear: () => undefined, onCharacterUpdate })));
        return onCharacterUpdate;
    };
    const textOf = (n: FakeNode): string => n.textContent + n.childNodes.map(textOf).join('');
    const rowOf = (name: string): FakeNode => root!.find('div').find(d => /^gear-item(\s|$)/.test(String(root!.props(d).className ?? '')) && textOf(d).includes(name))!;

    // Il dettaglio (DetailModal) ha bisogno di document/portali: non si monta senza jsdom (il selettore del dettaglio è coperto da
    // CarryPositionSelect.test.tsx e dal ricontrollo nel browser). Qui: il selettore in riga, ora anche su desktop (touchControls spento).
    it('desktop: un oggetto senza dettaglio ha il selettore in riga e sceglierlo «Indossato» mette worn', () => {
        const plain = { id: 'zz-unknown-item', instanceId: 'u1', name: 'Mystery Item', bulk: 0 } as EquippedItem;
        const onUpdate = mount([plain]);
        const selects = root!.find('select').filter(s => String(root!.props(s)['aria-label'] ?? '').startsWith('Carrying position'));
        expect(selects).toHaveLength(1);
        act(() => { (root!.props(selects[0]).onChange as (e: unknown) => void)({ currentTarget: { value: 'worn' }, stopPropagation: () => undefined }); });
        expect(onUpdate).toHaveBeenCalledTimes(1);
        expect((onUpdate.mock.calls[0][0] as Character).equipment[0].worn).toBe(true);
    });

    it('trascinare un oggetto investito su «Pronto» non lo sposta e mostra l\'avviso', () => {
        const alertSpy = vi.fn();
        vi.stubGlobal('alert', alertSpy);
        const onUpdate = mount([ring]);
        const row = rowOf('Test Ring');
        expect(row).toBeTruthy();
        const dt = { effectAllowed: '', setData: () => undefined };
        act(() => { (root!.props(row).onDragStart as (e: unknown) => void)({ dataTransfer: dt, target: { classList: { add: () => undefined } } }); });
        const dropTargets = root!.find('div').filter(d => typeof root!.props(d).onDrop === 'function');
        // sezioni nell'ordine: Indossato, Pronto (poi i contenitori)
        const ready = dropTargets[1];
        act(() => { (root!.props(ready).onDrop as (e: unknown) => void)({ preventDefault: () => undefined }); });
        expect(alertSpy).toHaveBeenCalledWith(en['gear.carryInvestedHint']);
        expect(onUpdate).not.toHaveBeenCalled();
    });
});

// @vitest-environment happy-dom
/**
 * Attivazioni «ogni ora» di oggetti e materiali creati dal giocatore: il tempo lo tiene il tavolo, quindi il bottone che ridà
 * l'uso si chiama «Disponibile di nuovo», come per gli incantesimi orari; le altre frequenze restano «Ripristina usi».
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../../hooks/useLanguage';
import { getShields } from '../../../data/pf2e-loader';
import { createCustomEquippedItem, emptyCustomActivation, emptyCustomItemForm } from '../../../utils/customItems';
import { emptyCustomPack, resetCustomPackCache, setCustomPack } from '../../../utils/customPack';
import { it as dictionary } from '../../../i18n/it';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../../types';
import type { CustomMaterial } from '../../../types/customMaterials';
import { CustomItemMechanics } from './CustomItemMechanics';
import { CustomMaterialBlock } from './CustomMaterialBlock';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ALLOY: CustomMaterial = {
    id: 'custom:hour-alloy', name: 'Hour-Alloy', description: '', traits: [], level: 5, rarity: 'rare',
    grades: { standard: {
        minLevel: 5, priceGp: 50, hardness: 8, hp: 40,
        shield: { effects: [], activations: [
            { id: 'ore', name: 'Ogni ora', actions: '1', traits: [], frequency: { max: 1, per: 'hour' }, description: '' },
            { id: 'giorno', name: 'Ogni giorno', actions: '1', traits: [], frequency: { max: 1, per: 'day' }, description: '' },
        ] },
    } },
};

let container: HTMLDivElement;
let root: Root | undefined;

const Entry = ({ entry, material }: { entry: EquippedItem; material?: boolean }) => {
    const [character, setCharacter] = useState<Character>({ ...createEmptyCharacter(), equipment: [entry] });
    const props = { character, entry: character.equipment[0], onCharacterUpdate: setCharacter };
    return material ? <CustomMaterialBlock {...props} kind="shield" /> : <CustomItemMechanics {...props} />;
};

async function open(entry: EquippedItem, material = false): Promise<void> {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root!.render(<LanguageProvider><Entry entry={entry} material={material} /></LanguageProvider>); });
}

const row = (name: string) => Array.from(container.querySelectorAll<HTMLElement>('.custom-item-activation'))
    .find(r => r.querySelector('.custom-item-activation-name')?.textContent?.startsWith(name))!;
const buttons = (name: string) => Array.from(row(name).querySelectorAll('button')).map(b => b.textContent);
const press = async (name: string, label: string) => {
    await act(async () => { Array.from(row(name).querySelectorAll('button')).find(b => b.textContent === label)!.click(); });
};

const USE = dictionary['customItem.use'];
const AGAIN = dictionary['spells.shape.restore'];
const RESET = dictionary['customItem.resetUses'];

async function check(entry: EquippedItem, material: boolean): Promise<void> {
    await open(entry, material);
    expect(buttons('Ogni ora')).toEqual([USE]);
    await press('Ogni ora', USE);
    expect(buttons('Ogni ora')).toEqual([USE, AGAIN]);
    await press('Ogni ora', AGAIN);
    expect(buttons('Ogni ora')).toEqual([USE]);
    expect(row('Ogni ora').querySelector('.custom-item-uses')!.textContent).toContain('1/1');
    await press('Ogni giorno', USE);
    expect(buttons('Ogni giorno')).toEqual([USE, RESET]);
}

beforeEach(() => { setCustomPack({ ...emptyCustomPack(), materials: [ALLOY] }); });
afterEach(async () => {
    if (root) await act(async () => { root!.unmount(); });
    root = undefined;
    container?.remove();
    localStorage.clear();
    resetCustomPackCache();
});

describe('«Disponibile di nuovo» sulle attivazioni orarie', () => {
    it('mostra il tratto proprio di un’attivazione senza interpretarne il suffisso', async () => {
        await open(createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Rod', activations: [
            { ...emptyCustomActivation(), name: 'Bagliore', traits: 'agile-5, Fuoco' },
        ] }));
        expect(Array.from(row('Bagliore').querySelectorAll('.trait-badge'), e => e.textContent)).toEqual(['agile-5', 'Fuoco']);
    });

    it('mostra il tratto proprio del materiale nella scheda dell’oggetto', async () => {
        setCustomPack({ ...emptyCustomPack(), materials: [{ ...ALLOY, traits: ['luce-di-Luna'] }] });
        const shield = getShields().find(s => s.name === 'Steel Shield')!;
        await open({ id: shield.id, name: shield.name, bulk: 1, customization: { material: ALLOY.id } as EquippedItem['customization'] }, true);
        expect(container.textContent).toContain('luce-di-Luna');
    });

    it('oggetto creato dal giocatore', async () => {
        const activation = (id: string, name: string, freqPer: 'hour' | 'day') => ({ ...emptyCustomActivation(), id, name, freqMax: 1, freqPer });
        await check(createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Rod', activations: [activation('a', 'Ogni ora', 'hour'), activation('b', 'Ogni giorno', 'day')] }), false);
    });

    it('materiale creato dal giocatore', async () => {
        const shield = getShields().find(s => s.name === 'Steel Shield')!;
        // il materiale del giocatore ha un id suo, fuori dall'elenco dei materiali delle regole
        await check({ id: shield.id, instanceId: 's1', name: shield.name, bulk: 1, customization: { material: ALLOY.id } as unknown as EquippedItem['customization'] }, true);
    });
});

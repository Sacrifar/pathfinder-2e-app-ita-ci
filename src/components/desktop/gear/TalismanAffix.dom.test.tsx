// @vitest-environment happy-dom
/** I dettagli di un talismano nell'inventario: a cosa è applicato, cosa dice lo stato, e il tasto che lo consuma */
import React, { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../../types/character';
import { getArmor, getGear, getShields, getWeapons } from '../../../data/pf2e-loader';
import { getClassIdByName } from '../../../data/classMetadata';
import { loadContentTranslations } from '../../../data/i18n';
import { LanguageProvider } from '../../../hooks/useLanguage';
import { SpellGrantingConfig } from './SpellGrantingConfig';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let saved: Character;

beforeAll(async () => { await loadContentTranslations(); }, 90_000);
beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const entry = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const found = [...getGear(), ...getWeapons(), ...getShields(), ...getArmor()].find(i => i.name === name)!;
    return { id: found.id, instanceId: `i-${name}`, name, bulk: 0, quantity: 1, ...extra } as EquippedItem;
};
const sword = (extra: Partial<EquippedItem> = { wielded: { hands: 1 } }) => entry('Longsword', extra);

const Harness: React.FC<{ initial: Character; item: string }> = ({ initial, item }) => {
    const [character, setCharacter] = useState(initial);
    saved = character;
    return <SpellGrantingConfig character={character} itemId={entry(item).id} instanceKey={`i-${item}`} onCharacterUpdate={next => { saved = next; setCharacter(next); }} />;
};

async function open(equipment: EquippedItem[], item: string, language: 'it' | 'en' = 'it', extra: Partial<Character> = {}) {
    localStorage.setItem('pf2e-language', language);
    const initial = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 16, equipment, ...extra } as Character;
    await act(async () => { root.render(<LanguageProvider><Harness initial={initial} item={item} /></LanguageProvider>); });
}
const options = () => Array.from(container.querySelector('select')!.options).map(o => o.textContent);
const status = () => container.querySelector('[data-testid="spellheart-affix-status"]')?.textContent;
const useButton = () => Array.from(container.querySelectorAll('button')).find(b => /Usa il talismano|Use talisman/.test(b.textContent ?? ''));
const choose = async (value: string) => {
    await act(async () => {
        const select = container.querySelector('select')!;
        select.value = value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
    });
};

describe('dettagli di un talismano', () => {
    it('senza incantesimi: titolo «Talismano», stato e «Usa il talismano» solo con l\'ospite in uso', async () => {
        await open([sword({}), entry('Dispelling Sliver'), entry('Potency Crystal', { quantity: 2 })], 'Potency Crystal');
        expect(container.querySelector('h4')?.textContent).toBe('Talismano');
        expect(options()).toEqual(['Niente', 'Spada d\'Arme (non indossata né impugnata)']);
        expect(status()).toBe('Un talismano si attiva solo applicato a un oggetto.');
        expect(useButton()).toBeUndefined();

        await choose('i-Longsword');
        expect(status()).toBe("Applicato, ma si attiva solo indossando o impugnando quell'oggetto.");
        expect(useButton()).toBeUndefined();
    });

    it('«Usa il talismano» consuma una copia, che si stacca', async () => {
        await open([sword(), entry('Potency Crystal', { quantity: 2, affixedTo: 'i-Longsword' })], 'Potency Crystal');
        expect(status()).toBe("Applicato: attivalo da qui o al tavolo; attivato, si consuma.");
        await act(async () => { useButton()!.click(); });
        expect(saved.equipment[1].quantity).toBe(1);
        expect(saved.equipment[1].affixedTo).toBeUndefined();
        expect(status()).toBe('Un talismano si attiva solo applicato a un oggetto.');
    });

    it('con un incantesimo: niente menu degli incantesimi, e lo si attiva dalla linguetta Innati', async () => {
        await open([sword(), entry('Dispelling Sliver', { affixedTo: 'i-Longsword' })], 'Dispelling Sliver');
        expect(container.querySelectorAll('select')).toHaveLength(1);
        expect(status()).toBe('Applicato: il suo incantesimo è nella linguetta Innati; lanciato, il talismano si consuma.');
        expect(useButton()).toBeUndefined();
        expect(container.textContent).toContain('Taglio Dissolvente');
    });

    it('un oggetto che ha già un cuore o un talismano lo dice', async () => {
        await open([sword(), entry('Flaming Star', { affixedTo: 'i-Longsword' }), entry('Potency Crystal')], 'Potency Crystal');
        expect(options()).toEqual(['Niente', 'Spada d\'Arme (ha già un cuore incantato o un talismano)']);
    });

    it('in inglese', async () => {
        await open([sword(), entry('Potency Crystal', { affixedTo: 'i-Longsword' })], 'Potency Crystal', 'en');
        expect(container.querySelector('h4')?.textContent).toBe('Talisman');
        expect(status()).toBe('Affixed: activate it here or at the table; once activated it is consumed.');
        expect(useButton()?.textContent).toBe('Use talisman');
    });
});

describe('Scudetto Artiglio di Drago: il Soffio di Drago vuole anche cammeo e trofeo', () => {
    const shield = () => entry('Steel Shield');
    const raised = () => ({ equippedShield: shield().id, equippedShieldInstanceId: 'i-Steel Shield' }) as Partial<Character>;

    it('senza gli altri due non c\'è l\'incantesimo, e si consuma da qui', async () => {
        await open([shield(), entry('Dragonclaw Scutcheon', { affixedTo: 'i-Steel Shield' })], 'Dragonclaw Scutcheon', 'it', raised());
        expect(status()).toBe('Applicato: attivalo da qui o al tavolo; attivato, si consuma.');
        await act(async () => { useButton()!.click(); });
        expect(saved.equipment.map(e => e.name)).toEqual(['Steel Shield']);
    });

    it('con gli altri due si attiva dalla riga degli Innati', async () => {
        await open([
            shield(), entry('Dragonclaw Scutcheon', { affixedTo: 'i-Steel Shield' }),
            sword(), entry('Dragontooth Trophy', { affixedTo: 'i-Longsword' }), entry('Leather Armor'),
            entry('Dragonscale Cameo', { affixedTo: 'i-Leather Armor' }),
        ], 'Dragonclaw Scutcheon', 'it', raised());
        expect(status()).toBe('Applicato: il suo incantesimo è nella linguetta Innati; lanciato, il talismano si consuma.');
        expect(useButton()).toBeUndefined();
    });
});

describe('oggetto con un solo incantesimo', () => {
    it('niente menu «Incantesimo» da cui poterlo togliere', async () => {
        await open([entry('Invisibility Potion')], 'Invisibility Potion');
        expect(container.querySelector('select')).toBeNull();
        expect(container.textContent).toContain('1 azione: la bevi.');
    });
});

describe('pietra runica sciolta', () => {
    it('una runa non incisa non ha opzioni degli incantesimi', async () => {
        await open([entry('Flickering')], 'Flickering');
        expect(container.textContent).toBe('');
    });
});

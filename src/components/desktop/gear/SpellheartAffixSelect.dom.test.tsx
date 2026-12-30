// @vitest-environment happy-dom
/** Il menu «Applicato a» di un cuore incantato, dentro le opzioni dell'oggetto: cosa vede il giocatore e cosa salva */
import React, { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../../types/character';
import { getGear, getWeapons } from '../../../data/pf2e-loader';
import { getClassIdByName } from '../../../data/classMetadata';
import { loadContentTranslations } from '../../../data/i18n';
import { LanguageProvider } from '../../../hooks/useLanguage';
import { getItemGrantedSpellEntries } from '../../../utils/itemGrantedSpellList';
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
    const found = [...getGear(), ...getWeapons()].find(i => i.name === name)!;
    return { id: found.id, instanceId: `i-${name}`, name, bulk: 0, quantity: 1, ...extra } as EquippedItem;
};
const sword = () => entry('Longsword', { wielded: { hands: 1 } });

const Harness: React.FC<{ initial: Character; heart: string }> = ({ initial, heart }) => {
    const [character, setCharacter] = useState(initial);
    saved = character;
    return <SpellGrantingConfig character={character} itemId={entry(heart).id} instanceKey={`i-${heart}`} onCharacterUpdate={next => { saved = next; setCharacter(next); }} />;
};

async function open(equipment: EquippedItem[], heart: string) {
    localStorage.setItem('pf2e-language', 'it');
    const initial = { ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 9, equipment } as Character;
    await act(async () => { root.render(<LanguageProvider><Harness initial={initial} heart={heart} /></LanguageProvider>); });
}
const select = () => container.querySelector('select') as HTMLSelectElement;
const options = () => Array.from(select().options).map(o => o.textContent);
const status = () => container.querySelector('[data-testid="spellheart-affix-status"]')?.textContent;
const choose = async (value: string) => {
    await act(async () => {
        select().value = value;
        select().dispatchEvent(new Event('change', { bubbles: true }));
    });
};

describe('menu «Applicato a»', () => {
    it('elenca armi e armature adatte; applicando il cuore si accendono i suoi incantesimi', async () => {
        await open([sword(), entry('Dagger'), entry('Flaming Star')], 'Flaming Star');
        expect(container.querySelectorAll('select')).toHaveLength(1);
        expect(options()).toEqual(['Niente', 'Spada d\'Arme', 'Pugnale (non indossata né impugnata)']);
        expect(status()).toBe("Un cuore incantato funziona solo applicato a un'armatura o a un'arma.");
        expect(getItemGrantedSpellEntries(saved)).toEqual([]);

        await choose('i-Longsword');
        expect(status()).toBe('Applicato: i suoi incantesimi sono nella linguetta Innati.');
        expect(saved.equipment[2].affixedTo).toBe('i-Longsword');
        expect(getItemGrantedSpellEntries(saved)).toHaveLength(1);

        await choose('i-Dagger');
        expect(status()).toBe("Applicato, ma si attiva solo indossando quell'armatura o impugnando quell'arma.");
        await choose('');
        expect(saved.equipment[2].affixedTo).toBeUndefined();
    });

    it('un oggetto che ha già un cuore lo dice', async () => {
        await open([sword(), entry('Flaming Star', { affixedTo: 'i-Longsword' }), entry('Jolt Coil')], 'Jolt Coil');
        expect(options()).toEqual(['Niente', 'Spada d\'Arme (ha già un cuore incantato o un talismano)']);
    });

    it('la regola del metallo è scritta sotto il menu', async () => {
        await open([entry('Thorn Triad')], 'Thorn Triad');
        expect(container.textContent).toContain("Solo un'armatura non di metallo, oppure un'arma.");
    });
});

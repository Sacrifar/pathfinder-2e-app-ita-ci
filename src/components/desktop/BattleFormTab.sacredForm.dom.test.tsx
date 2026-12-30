// @vitest-environment happy-dom
/**
 * BattleFormTab, Sacred Form: con una divinità si sceglie fra armamento generico e arma preferita, a forma attiva e in anteprima; la scelta
 * si salva sul personaggio e il Colpo, il nome e il tiro sono quelli dell'arma. Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { createEmptyCharacter } from '../../types/character';
import type { Character } from '../../types/character';
import { getBattleForms } from '../../data/battleForms';
import { getDeities } from '../../data/deities';
import { getAncestries, getSpells } from '../../data/pf2e-loader';
import { activateBattleForm } from '../../utils/battleFormState';
import { BattleFormTab } from './BattleFormTab';

const rollDice = vi.fn();
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => itDict[k] ?? k, language: 'it' }) }));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let current: Character;

const base = (deityName: string | undefined): Character => ({
    ...createEmptyCharacter(), level: 15,
    abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 18, cha: 10 },
    hitPoints: { current: 100, max: 100, temporary: 0 },
    spellcasting: { knownSpells: [getSpells().find(s => s.name === 'Sacred Form')!.id] },
    ...(deityName ? { deityId: getDeities().find(d => d.name === deityName)!.id } : {}),
} as unknown as Character);

const active = (deityName: string | undefined): Character =>
    activateBattleForm(base(deityName), { formId: getBattleForms().find(f => f.family === 'Sacred Form')!.id, rank: 6 });

function Host({ initial }: { initial: Character }) {
    const [character, setCharacter] = useState(initial);
    current = character;
    return <BattleFormTab character={character} onCharacterUpdate={setCharacter} />;
}

async function open(character: Character): Promise<void> {
    await act(async () => { root.render(<Host initial={character} />); });
}
const picker = () => container.querySelector<HTMLSelectElement>('select[data-sacred-weapon]');
const warnings = () => container.querySelector('.battle-form-warnings')!.textContent ?? '';
const strikeEl = (slug: string) => container.querySelector<HTMLElement>(`[data-strike="${slug}"]`);
const damageButton = (slug: string) => Array.from(strikeEl(slug)!.querySelectorAll<HTMLButtonElement>('.battle-form-strike-buttons button'))[3];
async function choose(value: string): Promise<void> {
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(picker()!, value);
        picker()!.dispatchEvent(new Event('change', { bubbles: true }));
    });
}

describe('BattleFormTab: Sacred Form, armamento o arma preferita', () => {
    beforeEach(() => {
        rollDice.mockReset();
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
    });

    it('a forma attiva: la scelta si salva, cambia nome, dado, tratti e tiro; tornando al generico si toglie', async () => {
        await open(active('Iomedae'));
        expect(Array.from(picker()!.options).map(o => o.value)).toEqual(['', 'longsword']);
        expect(picker()!.value).toBe('');
        const genericName = strikeEl('sacred-armament')!.querySelector('.battle-form-row-name')!.textContent;
        expect(genericName).toBe('Armamento Sacro');
        await choose('longsword');
        expect(current.sacredFormWeapon).toBe('longsword');
        const name = strikeEl('sacred-armament')!.querySelector('.battle-form-row-name')!.textContent!;
        expect(name.toLowerCase()).toContain('spada d\'arme');
        expect(damageButton('sacred-armament').textContent).toContain('3d8+8+1d6');
        await act(async () => { damageButton('sacred-armament').click(); });
        expect(rollDice.mock.calls[0][0]).toBe('3d8+8+1d6');
        expect(rollDice.mock.calls[0][1].toLowerCase()).toContain('spada d\'arme');
        await choose('');
        expect(current.sacredFormWeapon).toBeUndefined();
        expect(damageButton('sacred-armament').textContent).toContain('3d6+8+1d6');
    });

    it('in anteprima c\'è la stessa scelta e attivando la forma resta', async () => {
        await open(base('Pharasma'));
        await choose('dagger');
        expect(strikeEl('sacred-armament-thrown')!.querySelector('.battle-form-row-name')!.textContent).toContain(itDict['battleForm.armamentThrown']);
        expect(strikeEl('sacred-armament-thrown')!.querySelector('.battle-form-strike-range')).not.toBeNull();
        await act(async () => { container.querySelector<HTMLButtonElement>('.battle-form-picker button.btn-primary')!.click(); });
        expect(current.battleForm).toBeDefined();
        expect(current.sacredFormWeapon).toBe('dagger');
        expect(strikeEl('sacred-armament-thrown')).not.toBeNull();
    });

    it('senza divinità non c\'è nessuna scelta', async () => {
        await open(active(undefined));
        expect(strikeEl('sacred-armament')).not.toBeNull();
        expect(picker()).toBeNull();
    });

    it('un\'altra forma non mostra la scelta', async () => {
        const bear = getBattleForms().find(f => f.name === 'Animal Form (Bear)')!;
        await open(activateBattleForm(base('Iomedae'), { formId: bear.id, rank: 2 }));
        expect(picker()).toBeNull();
    });

    it('PG Piccolo con un Pugno forte: attacco +21, taglia Piccola e le mani ci sono', async () => {
        const brawler = {
            ...base(undefined),
            ancestryId: getAncestries().find(a => a.name === 'Halfling')!.id,
            abilityScores: { str: 22, dex: 10, con: 10, int: 10, wis: 18, cha: 10 },
            weaponProficiencies: [{ category: 'unarmed', proficiency: 'master' }],
        } as unknown as Character;
        await open(activateBattleForm(brawler, { formId: getBattleForms().find(f => f.family === 'Sacred Form')!.id, rank: 6 }));
        expect(strikeEl('sacred-armament')!.querySelector('.battle-form-strike-buttons button')!.textContent).toContain('+21');
        expect(Array.from(container.querySelectorAll('.battle-form-stat-value')).map(e => e.textContent)).toContain(itDict['situational.size.small']);
        expect(warnings()).toContain(itDict['battleForm.warn.hands']);
        expect(warnings()).not.toContain(itDict['battleForm.warn.noHands']);
        expect(warnings()).not.toContain(itDict['battleForm.warn.space']);
    });
});

describe('BattleFormTab: avvertenze sugli incantesimi dove il testo della forma dice altro', () => {
    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
    });

    const openForm = async (name: string, rank: number) => {
        await open(activateBattleForm(base(undefined), { formId: getBattleForms().find(f => f.name === name)!.id, rank }));
    };

    it('Forma Vegetale (arboreo): «you can speak in this form, but you still can\'t Cast a Spell»', async () => {
        await openForm('Plant Form (Arboreal)', 5);
        expect(warnings()).toContain('puoi però parlare');
        expect(warnings()).not.toContain(itDict['battleForm.warn.noCast']);
    });

    it('Rampaging Form: il trucchetto concesso dalla forma si può lanciare', async () => {
        await openForm('Rampaging Form', getBattleForms().find(f => f.name === 'Rampaging Form')!.rank);
        expect(warnings()).toContain('salvo il trucchetto concesso dalla forma');
        expect(warnings()).not.toContain(itDict['battleForm.warn.noCast']);
    });

    it('le altre forme restano senza incantesimi né parola', async () => {
        await openForm('Plant Form (Flytrap)', 5);
        expect(warnings()).toContain(itDict['battleForm.warn.noCast']);
    });
});

// @vitest-environment happy-dom
/**
 * L'uso di un oggetto è della sua attivazione, non dell'incantesimo scelto: cambiare la scelta dopo il lancio non lo ridà.
 * Bacchette: GM Core p. 282 (una volta al giorno); Gate Attenuator: Rage of Elements p. 224 (una attivazione, una volta al giorno).
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getGear, getSpells } from '../../../data';
import { getClassIdByName } from '../../../data/classMetadata';
import { getSpellGrantingItem, isUncountedFrequency } from '../../../data/spellGrantingItems';
import { LanguageProvider } from '../../../hooks/useLanguage';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../../types/character';
import { prepareCharacterUpdate as salva } from '../../../utils/characterUpdate';
import { getItemGrantedSpellEntries, overchargeWand, resetItemGrantedSpellsOnRest, spendItemGrantedSpell } from '../../../utils/itemGrantedSpellList';
import { prepareStoredCharacter } from '../../../utils/prepareStoredCharacter';
import { SpellGrantingConfig } from './SpellGrantingConfig';
import { WandConfig } from './WandConfig';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); });

const incantesimo = (nome: string) => getSpells().find(s => s.name === nome)!.id;
const oggetto = (nome: string, instanceId: string, altro: Partial<EquippedItem> = {}): EquippedItem =>
    ({ id: getGear().find(g => g.name === nome)!.id, instanceId, name: nome, bulk: 0, quantity: 1, invested: true, ...altro } as EquippedItem);
const mago = (...equipment: EquippedItem[]) => salva({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 5, equipment } as Character);
const riaperto = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));

/** Le righe di un oggetto: «Fear 0/1» */
const righe = (c: Character, instanceId: string) => getItemGrantedSpellEntries(c).filter(e => e.castItemKey === instanceId)
    .map(e => `${getSpells().find(s => s.id === e.spellId)!.name} ${e.castsLeft}/${e.maxCasts}`);
const lancia = (c: Character, instanceId: string, nome: string) => salva(spendItemGrantedSpell(c, instanceId, incantesimo(nome)));
/** Il menu a tendina vero dell'oggetto */
async function scegli(c: Character, instanceId: string, valore: string): Promise<Character> {
    let dopo: Character | undefined;
    const item = c.equipment.find(e => e.instanceId === instanceId)!;
    const Config = item.name.includes('Wand') ? WandConfig : SpellGrantingConfig;
    await act(async () => { root.render(<LanguageProvider><Config key={Math.random()} character={c} itemId={item.id} instanceKey={instanceId} onCharacterUpdate={x => { dopo = x; }} /></LanguageProvider>); });
    const menu = container.querySelector('select')!;
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(menu, valore);
        menu.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(dopo, 'la scelta ha salvato').toBeTruthy();
    return salva(dopo!);
}

const BACCHETTA = 'Magic Wand (2nd-Rank Spell)';

describe('Un oggetto già usato resta usato anche con un\'altra scelta', () => {
    it('Magic Wand: Fear lanciato, scelto Sleep → 0/1; il riposo ridà il lancio', async () => {
        const c = lancia(mago(oggetto(BACCHETTA, 'b1', { wand: { spellId: incantesimo('Fear') } })), 'b1', 'Fear');
        expect(righe(c, 'b1')).toEqual(['Fear 0/1']);
        const cambiata = await scegli(c, 'b1', incantesimo('Sleep'));
        expect(righe(cambiata, 'b1')).toEqual(['Sleep 0/1']);
        expect(righe(riaperto(cambiata), 'b1')).toEqual(['Sleep 0/1']);
        // Non si rilancia, e tornando indietro non cambia niente
        expect(righe(lancia(cambiata, 'b1', 'Sleep'), 'b1')).toEqual(['Sleep 0/1']);
        expect(righe(await scegli(cambiata, 'b1', incantesimo('Fear')), 'b1')).toEqual(['Fear 0/1']);
        const riposato = salva(resetItemGrantedSpellsOnRest(cambiata));
        expect(righe(riposato, 'b1')).toEqual(['Sleep 1/1']);
        expect(righe(await scegli(riposato, 'b1', incantesimo('Fear')), 'b1')).toEqual(['Fear 1/1']);
    });

    it('cambiare prima del lancio lo lascia intero; due bacchette hanno usi separati', async () => {
        const c = mago(oggetto(BACCHETTA, 'b1', { wand: { spellId: incantesimo('Fear') } }), oggetto(BACCHETTA, 'b2', { wand: { spellId: incantesimo('Fear') } }));
        const cambiata = await scegli(c, 'b1', incantesimo('Sleep'));
        expect(righe(cambiata, 'b1')).toEqual(['Sleep 1/1']);
        const usata = await scegli(lancia(cambiata, 'b1', 'Sleep'), 'b1', incantesimo('Fear'));
        expect([righe(usata, 'b1'), righe(usata, 'b2')]).toEqual([['Fear 0/1'], ['Fear 1/1']]);
    });

    it('il sovraccarico resta com\'è: concesso una volta, la seconda distrugge la bacchetta', async () => {
        const c = await scegli(lancia(mago(oggetto(BACCHETTA, 'b1', { wand: { spellId: incantesimo('Fear') } })), 'b1', 'Fear'), 'b1', incantesimo('Sleep'));
        const una = overchargeWand(c, 'b1');
        expect(una.cast).toBe(true);
        expect(getItemGrantedSpellEntries(una.character)[0]).toMatchObject({ castsLeft: 0, wand: { overcharged: true, checkPending: true } });
        const due = overchargeWand(una.character, 'b1');
        expect(due.cast).toBe(false);
        expect(due.character.equipment[0].wand).toMatchObject({ destroyed: true });
    });

    it.each(['Gate Attenuator', 'Gate Attenuator (Greater)', 'Gate Attenuator (Major)'])('%s: aria lanciata, sintonizzato sulla terra → 0/1', async nome => {
        const scelte = getSpellGrantingItem(oggetto(nome, 'g').id)!.choices;
        const di = (valore: string) => getSpells().find(s => s.id === scelte.find(x => x.value === valore)!.spellId)!.name;
        const pronto = mago(oggetto(nome, 'g', { spellGrant: { selectedChoice: 'air' } } as Partial<EquippedItem>));
        expect(righe(await scegli(pronto, 'g', 'earth'), 'g')).toEqual([`${di('earth')} 1/1`]);
        const cambiato = await scegli(lancia(pronto, 'g', di('air')), 'g', 'earth');
        expect(righe(cambiato, 'g')).toEqual([`${di('earth')} 0/1`]);
        expect(righe(riaperto(cambiato), 'g')).toEqual([`${di('earth')} 0/1`]);
        expect(righe(salva(resetItemGrantedSpellsOnRest(cambiato)), 'g')).toEqual([`${di('earth')} 1/1`]);
    });

    it('ogni oggetto con più scelte e usi contati: la spesa di una scelta vale per tutte', () => {
        const provati: string[] = [];
        for (const g of getGear()) {
            const def = getSpellGrantingItem(g.id);
            if (!def || def.consumed || def.choices.length < 2 || isUncountedFrequency(def.frequency)) continue;
            provati.push(g.name);
            for (const da of def.choices) for (const a of def.choices) {
                const pronto = { equipment: [oggetto(g.name, 'x', { spellGrant: { selectedChoice: da.value } } as Partial<EquippedItem>)] } as Character;
                const speso = spendItemGrantedSpell(pronto, 'x', da.spellId!);
                const altra = { ...speso, equipment: speso.equipment.map(e => ({ ...e, spellGrant: { selectedChoice: a.value } })) } as Character;
                expect(getItemGrantedSpellEntries(altra).map(e => e.castsLeft), `${g.name}: ${da.value} → ${a.value}`).toEqual([0]);
            }
        }
        expect(provati).toEqual(expect.arrayContaining(['Gate Attenuator', 'Gate Attenuator (Greater)', 'Gate Attenuator (Major)']));
    });

    it('un oggetto con più attivazioni le conta separate', () => {
        const nome = getGear().find(g => {
            const def = getSpellGrantingItem(g.id);
            const scelta = def?.choices[0];
            return def?.choices.length === 1 && !def.consumed && def.frequency === 'daily' && !def.rune && !def.inUse && !def.pair && !def.needsAffixed && !def.affix
                && (scelta?.extraSpellIds?.length ?? 0) > 0 && !scelta?.spellUses && !scelta?.spellMinLevels && !scelta?.spellCauses;
        })?.name;
        expect(nome, 'un oggetto con più attivazioni al giorno').toBeTruthy();
        const c = mago(oggetto(nome!, 'x'));
        const [prima, ...altre] = getItemGrantedSpellEntries(c);
        expect(altre.length).toBeGreaterThan(0);
        const dopo = getItemGrantedSpellEntries(spendItemGrantedSpell(c, 'x', prima.spellId));
        expect(dopo.map(e => e.castsLeft)).toEqual([prima.castsLeft! - 1, ...altre.map(e => e.castsLeft)]);
    });
});

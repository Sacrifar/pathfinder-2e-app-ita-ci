// @vitest-environment happy-dom
/**
 * Slot ristretti (Fonte divina del Chierico e gli altri): oltre alle icone, il gruppo ha la riga di ogni incantesimo che lo slot può contenere,
 * al rango dello slot. La riga è quella di tutte le altre (dettaglio, azioni 1/2/3 di Guarigione/Danno, finestra dei dadi) e il suo «Lancia»
 * spende lo slot ristretto, non uno slot normale (Player Core p. 111, Divine Font: slot in più al rango più alto, solo Guarigione o Danno).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats, getSpells } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character, type RestrictedSlot } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { damageElementText } from '../common/damageFormulaText';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest: Character;
let api: ReturnType<typeof useDiceRoller>;
const Probe = () => { api = useDiceRoller(); return null; };

function Harness({ initial }: { initial: Character }) {
    const [c, setC] = useState(initial);
    latest = c;
    return <SpellsPanel character={c} onCharacterUpdate={n => { latest = n; setC(n); }} />;
}
const mount = async (c: Character, language: 'en' | 'it' = 'en') => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><Harness initial={c} /></DiceRollerProvider></LanguageProvider>); });
};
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

const click = async (el: Element) => { await act(async () => { (el as HTMLElement).click(); }); };
const pick = async (select: HTMLSelectElement, value: string) => {
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, value);
        select.dispatchEvent(new Event('change', { bubbles: true }));
    });
};
const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const feat = (slug: string, level: number) => { const f = getFeats().find(x => x.id === slug)!; return { featId: f.rawId || f.id, level, source: 'class' as const, slotType: 'class' as const }; };

const groups = () => Array.from(container.querySelectorAll<HTMLElement>('.restricted-slot-group'));
const rows = (group: HTMLElement = groups()[0]) => Array.from(group.querySelectorAll<HTMLElement>('.spell-row'));
const names = (group?: HTMLElement) => rows(group).map(r => r.querySelector('.spell-row-name')!.textContent!.trim());
const castBtn = (row: HTMLElement) => row.querySelector<HTMLButtonElement>('.spell-cast-btn:not(.spell-summon-btn)')!;
const damageOf = (row: HTMLElement) => damageElementText(row.querySelector('.spell-row-damage')!);
const count = (group: HTMLElement = groups()[0]) => group.querySelector('[data-testid="slot-count"]')!.textContent;

const caster = (cls: string, level: number, spellcasting: Record<string, unknown>, extra: Partial<Character> = {}): Character => {
    const base = createEmptyCharacter();
    return recalculateCharacter({
        ...base, id: `pg-ristretti-${cls}`, level, classId: getClassIdByName(cls)!,
        spellcasting: { ...base.spellcasting!, proficiency: 'trained', ...spellcasting }, ...extra,
    } as Character);
};
const cleric = (level: number, extra: Partial<Character> = {}): Character => caster('Cleric', level,
    { spellcastingType: 'prepared', keyAbility: 'wis', tradition: 'divine' }, { deityId: 'deity-abadar', divineFontChoice: 'heal', ...extra });
/** Dopo il ricalcolo si impone lo slot ristretto da provare (le sue regole di costruzione hanno già i loro test) */
const withRestricted = (c: Character, slots: RestrictedSlot[], patch: Record<string, unknown> = {}): Character =>
    ({ ...c, spellcasting: { ...c.spellcasting!, ...patch, restrictedSlots: slots } }) as Character;

describe('Fonte divina del Chierico: la riga dell\'incantesimo ammesso', () => {
    it('Fonte di Danno al 5°: una riga «Harm» al rango 3 (3d8), nessuna «Heal», senza «Rimuovi»', async () => {
        await mount(cleric(5, { divineFontChoice: 'harm' }));
        expect(names()).toEqual(['Harm']);
        expect(damageOf(rows()[0])).toContain('3d8');
        expect(rows()[0].querySelector('.spell-remove-btn')).toBeNull();
        expect(rows()[0].querySelector('.spell-row-signature, .spell-row-heightened')).toBeNull();
    });

    it('«Cast» spende uno slot della Fonte e non tocca gli slot normali né i preparati', async () => {
        const c = cleric(5);
        await mount(c);
        const before = { spellSlots: latest.spellcasting!.spellSlots, preparedSlots: latest.spellcasting!.preparedSlots };
        expect(count()).toBe('5/5');
        await click(castBtn(rows()[0]));
        expect(latest.spellcasting!.restrictedSlots![0].used).toBe(1);
        expect(count()).toBe('4/5');
        expect(latest.spellcasting!.spellSlots).toEqual(before.spellSlots);
        expect(latest.spellcasting!.preparedSlots).toEqual(before.preparedSlots);
    });

    it('slot finiti: «Cast» disattivato; ripristinando un\'icona torna attivo', async () => {
        const c = cleric(5);
        await mount(withRestricted(c, [{ ...c.spellcasting!.restrictedSlots![0], used: 4 }]));
        await click(castBtn(rows()[0]));
        expect(count()).toBe('0/5');
        expect(castBtn(rows()[0]).disabled).toBe(true);
        await click(groups()[0].querySelector('.slot-icon:not(.available)')!);
        expect(castBtn(rows()[0]).disabled).toBe(false);
    });

    it('la finestra dei dadi tira al rango della Fonte, con le azioni scelte nella riga (2 azioni: +24 alla cura)', async () => {
        await mount(cleric(5));
        await click(rows()[0].querySelector('.spell-row-actions')!);
        expect(api.pendingSpellData!.heightenedLevel).toBe(3);
        expect(api.pendingSpellData!.healing).toContain('3d8');
        await pick(rows()[0].querySelector('select')!, '2');
        await click(rows()[0].querySelector('.spell-row-actions')!);
        expect(api.pendingSpellData!.healing).toContain('3d8+24');
        expect(damageOf(rows()[0])).toContain('24');
        // aprire il tiro non spende nulla: lo slot si spende una volta sola, con «Cast»
        expect(count()).toBe('5/5');
        await click(castBtn(rows()[0]));
        await click(rows()[0].querySelector('.spell-row-actions')!);
        expect(count()).toBe('4/5');
        await pick(rows()[0].querySelector('select')!, '3');
        expect(rows()[0].querySelector('.spell-row-area')!.textContent).toMatch(/30/);
    });

    it('il nome apre il dettaglio dell\'incantesimo', async () => {
        await mount(cleric(5));
        await click(rows()[0].querySelector('.spell-row-name')!);
        expect(container.querySelector('.spell-detail-modal h3')!.textContent).toBe('Heal');
        expect(container.querySelector('.spell-detail-modal .spell-rank-badge')!.textContent).toMatch(/3/);
    });

    it('in italiano la riga è «Guarigione»; al 1° livello è di rango 1 (1d8), con Healing Hands usa i d10', async () => {
        await mount(cleric(1, { feats: [feat('healing-hands', 1)] }), 'it');
        expect(names()).toEqual(['Guarigione']);
        expect(damageOf(rows()[0])).toContain('1d10');
    });

    it('livello su e giù: la riga segue il rango dello slot, gli slot usati restano', async () => {
        const high = cleric(9);
        const spent = withRestricted(high, [{ ...high.spellcasting!.restrictedSlots![0], used: 2 }]);
        const low = recalculateCharacter({ ...spent, level: 3 });
        await mount(recalculateCharacter({ ...low, level: 9 }));
        expect(damageOf(rows()[0])).toContain('5d8');
        expect(count()).toBe('3/5');
    });

    it('Fonte versatile (Guarigione e Danno): due righe che spendono lo stesso gruppo di slot', async () => {
        await mount(cleric(5, { feats: [feat('versatile-font', 2)] }));
        expect(names().sort()).toEqual(['Harm', 'Heal']);
        await click(castBtn(rows()[0]));
        await click(castBtn(rows()[1]));
        expect(latest.spellcasting!.restrictedSlots![0].used).toBe(2);
    });
});

describe('gli altri slot ristretti hanno le loro righe', () => {
    const slot = (source: RestrictedSlot['source'], rank: number, allowed: string[], max = 1): RestrictedSlot => ({ source, rank, max, used: 0, allowed });
    const sorcerer = (level: number, spellcasting: Record<string, unknown> = {}) =>
        caster('Sorcerer', level, { spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'divine', knownSpells: [], ...spellcasting });

    it('Stregone, Divine Evolution (incantatore spontaneo): Heal e Harm potenziati, niente firma né potenziamenti; il lancio spende lo slot ristretto', async () => {
        await mount(withRestricted(sorcerer(8), [slot('sorcerer-divine-evolution', 4, ['heal', 'harm'])]));
        expect(names().sort()).toEqual(['Harm', 'Heal']);
        expect(rows()[0].querySelector('.spell-row-signature, .spell-row-heightened, .spell-remove-btn')).toBeNull();
        const slots = latest.spellcasting!.spellSlots;
        await click(castBtn(rows()[0]));
        expect(latest.spellcasting!.restrictedSlots![0].used).toBe(1);
        expect(latest.spellcasting!.spellSlots).toEqual(slots);
        expect(castBtn(rows()[1]).disabled).toBe(true);
    });

    it('Primal Evolution: la riga di evocazione ha il pulsante «Summon…» finché lo slot è libero', async () => {
        await mount(withRestricted(sorcerer(8, { tradition: 'primal' }), [slot('sorcerer-primal-evolution', 4, ['summon-animal', 'summon-plant-or-fungus'])]));
        expect(names()).toEqual(['Summon Animal', 'Summon Plant or Fungus']);
        expect(rows()[0].querySelector('.spell-summon-btn')).not.toBeNull();
        await click(castBtn(rows()[0]));
        expect(rows()[0].querySelector('.spell-summon-btn')).toBeNull();
    });

    it('Gifted Power (ID Foundry): una riga per incantesimo del mistero, fino al rango dello slot', async () => {
        await mount(withRestricted(sorcerer(6), [slot('oracle-gifted-power', 3, [spellId('Fear'), spellId('Fireball'), spellId('Chain Lightning')])]));
        expect(names()).toEqual(['Fear', 'Fireball']);
    });

    it('Master Summoner: solo le evocazioni del repertorio distintive o imparate a quel rango, non tutte quelle del gioco', async () => {
        await mount(withRestricted(sorcerer(6), [slot('master-summoner', 3, [spellId('Summon Animal'), spellId('Summon Undead'), spellId('Summon Fey'), spellId('Summon Dragon')], 2)],
            {
                knownSpells: [spellId('Summon Animal'), spellId('Summon Undead'), spellId('Summon Fey'), spellId('Fear')],
                signatureSpells: [spellId('Summon Animal')],
                heightenedSpells: [{ spellId: spellId('Summon Fey'), heightenedLevel: 3 }],
            }));
        // Summon Undead (rango 1, né distintiva né imparata al 3°) resta fuori; Summon Dragon non è nel repertorio
        expect(names()).toEqual(['Summon Animal', 'Summon Fey']);
    });

    it('Conscious Spell Specialization: solo gli incantesimi della mente nel repertorio lanciabili a quel rango', async () => {
        await mount(withRestricted(sorcerer(14), [slot('conscious-spell-specialization', 3, ['fear', 'fireball', 'haste'])],
            { knownSpells: [spellId('Fear'), spellId('Fireball')] }));
        expect(names()).toEqual(['Fireball']); // Fear (rango 1, non di firma) non si lancia da uno slot di 3°; Haste non è nel repertorio
    });

    it('Conjurer of Corpses: la riga di Summon Undead con «Summon…», e lo slot speso la disattiva', async () => {
        await mount(withRestricted(caster('Necromancer', 6, { spellcastingType: 'prepared', keyAbility: 'int', tradition: 'occult' }),
            [slot('conjurer-of-corpses', 3, ['summon-undead'])]));
        expect(names()).toEqual(['Summon Undead']);
        expect(rows()[0].querySelector('.spell-summon-btn')).not.toBeNull();
        await click(castBtn(rows()[0]));
        expect(castBtn(rows()[0]).disabled).toBe(true);
    });

    it('Spell Mastery (ID Foundry): la riga dell\'incantesimo scelto, al rango dello slot', async () => {
        await mount(withRestricted(caster('Wizard', 20, { spellcastingType: 'prepared', keyAbility: 'int', tradition: 'arcane' }),
            [slot('spell-mastery', 5, [spellId('Fireball')])]));
        expect(names()).toEqual(['Fireball']);
        expect(damageOf(rows()[0])).toContain('10d6');
    });

    it('Unholy Resurrection: la riga di Raise Dead, e l\'intestazione scrive il nome (non lo slug)', async () => {
        await mount(withRestricted(caster('Necromancer', 14, { spellcastingType: 'prepared', keyAbility: 'int', tradition: 'occult' }),
            [slot('unholy-resurrection', 7, ['raise-dead'])]), 'it');
        expect(rows()).toHaveLength(1);
        expect(groups()[0].querySelector('.spell-description strong')!.textContent).not.toBe('raise-dead');
    });
});

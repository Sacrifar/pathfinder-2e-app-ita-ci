/** La cella «Danni» di un incantesimo senza danno nel dato dice quello che tirano i pulsanti (QA n271): mai «—» se c'è un tiro */
import { beforeAll, describe, expect, it } from 'vitest';
import { getSpells, type LoadedSpell } from '../../../data/pf2e-loader';
import type { Character } from '../../../types/character';
import { createEmptyCharacter } from '../../../types/character';
import { getSpellTextCell, summarizeDamageCell } from './spellTextRollFormulas';
import { getSpellTextRolls } from '../../../utils/spellTextRolls';
import { getSpellPersistentRolls } from '../../../utils/spellFailurePersistent';
import { getSpellHealingSteps } from '../../../utils/spellTextHealing';

let spells: LoadedSpell[] = [];
let character: Character;
beforeAll(() => {
    spells = getSpells();
    character = { ...createEmptyCharacter(), level: 19 };
});

const byName = (name: string) => spells.find(s => s.name === name)!;
const cell = (name: string, rank = byName(name).rank) => getSpellTextCell(character, byName(name), rank, { show: f => f, labels: { damage: 'Damage', healing: 'Healing' } });

describe('getSpellTextCell', () => {
    it('Holy Host e Life-Giving Form: la cura e i danni, ognuno nel suo ramo, nell\'ordine dei pulsanti', () => {
        expect(cell('Holy Host')).toMatch(/^Healing: 4d10\+16 · Damage: 8d6 fire \/ 4d6 mental \//);
        expect(cell('Life-Giving Form')).toBe('Healing: 6d8 vitality · Damage: 3d4 vitality');
    });

    it('il sanguinamento è persistente, una volta sola', () => {
        const army = cell('Unholy Army')!;
        expect(army).toContain('2d6 persistent bleed');
        expect(army).toContain('4d6 persistent bleed');
        expect(army).not.toMatch(/persistent persistent/);
        expect(army.replaceAll('persistent bleed', '')).not.toContain('bleed');
        expect(getSpellTextRolls(character, byName('Unholy Army'), 10)).toHaveLength(16);
        // Blood Infusion: i tre sanguinamenti sono gli esiti (un pulsante ciascuno), non un tiro in più
        expect(getSpellTextRolls(character, byName('Blood Infusion'), 1)).toEqual([]);
        expect(getSpellPersistentRolls(byName('Blood Infusion'), 1)).toHaveLength(3);
        expect(cell('Blood Infusion', 1)).toBe('1 / 1d6 / 2d6 persistent bleed');
    });

    it('anche il sanguinamento scritto nel dato è persistente (Blossoming Gore)', () => {
        expect(byName('Blossoming Gore').damage).toBe('10 persistent bleed');
        expect(spells.filter(s => /\bbleed\b/.test(s.damage ?? '') && !/persistent bleed/.test(s.damage!)).map(s => s.name)).toEqual([]);
    });

    it('solo persistente: la cella mostra gli esiti invece di «—»', () => {
        expect(cell('Incendiary Aura')).toMatch(/persistent fire/);
    });

    it('ogni incantesimo che ha un tiro ha anche una cella', () => {
        const empty = spells.filter(s => !s.damage).filter(s => {
            const rolls = getSpellTextRolls(character, s, s.rank).length
                + getSpellPersistentRolls(s, s.rank).length
                + (getSpellHealingSteps(s.name, s.rank)?.length ?? 0);
            return rolls > 0 && !getSpellTextCell(character, s, s.rank, { show: f => f, labels: { damage: 'Damage', healing: 'Healing' } });
        });
        expect(empty.map(s => s.name)).toEqual([]);
    });

    it('niente tiri, niente cella', () => {
        expect(cell('Light')).toBeUndefined();
    });
});

describe('summarizeDamageCell', () => {
    const many = () => '{n} rolls';

    it('fino a quattro alternative restano scritte, oltre diventano un conteggio, ramo per ramo', () => {
        expect(summarizeDamageCell('4d10 / 4d8 / 4d6 / 4d4 vitality', many)).toBe('4d10 / 4d8 / 4d6 / 4d4 vitality');
        expect(summarizeDamageCell('Healing: 4d10+16 · Damage: 1d6 / 2d6 / 3d6 / 4d6 / 5d6', many)).toBe('Healing: 4d10+16 · Damage: 5 rolls');
        expect(summarizeDamageCell('1d6 / 2d6 / 3d6 / 4d6 / 5d6 fire', many)).toBe('5 rolls');
        expect(summarizeDamageCell('6d6 fire', many)).toBe('6d6 fire');
        expect(summarizeDamageCell('—', many)).toBe('—');
    });
});

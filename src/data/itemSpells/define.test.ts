/**
 * Il costruttore degli oggetti registrati per categoria: finché i file delle categorie sono vuoti, lo prova una voce inventata
 * su un oggetto vero (tolta dopo: i test condividono il registro).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../types';
import { getGear, getSpells } from '../pf2e-loader';
import { getClassIdByName } from '../classMetadata';
import { SPELL_GRANTING_ITEMS } from '../spellGrantingItems';
import { buildCastItem, type CastItemDef } from './define';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { initializeSpellcastingForClass } from '../../utils/spellcastingInitializer';
import { getItemGrantedSpellEntries, spendItemGrantedSpell } from '../../utils/itemGrantedSpellList';

// Un oggetto che non lancia niente e non sarà mai registrato: l'afterEach toglie la sua voce dal registro condiviso
const host = () => getGear().find(i => i.name === 'Torch')!;
const spell = (name: string) => getSpells().find(s => s.name === name)!.id;

const register = (extra: Partial<CastItemDef> = {}) => {
    SPELL_GRANTING_ITEMS[host().id] = buildCastItem({
        id: host().id,
        name: host().name,
        casts: [
            { spellId: spell('Light'), rank: 0, frequency: 'unlimited' },
            { spellId: spell('Fly'), rank: 4, frequency: 'daily', useKey: 'one' },
            { spellId: spell('Haste'), rank: 3, frequency: 'daily', useKey: 'one' },
        ],
        note: 'note',
        noteIt: 'nota',
        ...extra,
    });
};
const wizard = (item: Partial<EquippedItem> = {}) => recalculateCharacter(initializeSpellcastingForClass({
    ...createEmptyCharacter(),
    classId: getClassIdByName('Wizard')!,
    level: 10,
    equipment: [{ id: host().id, instanceId: 'i-item', name: host().name, bulk: 0, quantity: 1, ...item } as EquippedItem],
} as Character));

describe('oggetti registrati per categoria', () => {
    afterEach(() => { delete SPELL_GRANTING_ITEMS[host().id]; });

    it('rango e frequenza per incantesimo, uso condiviso, e nessun incantesimo tra quelli del personaggio', () => {
        register();
        const character = wizard();
        const entries = getItemGrantedSpellEntries(character);

        expect(entries.map(e => [e.spellId, e.rank, e.frequency])).toEqual([
            [spell('Light'), 0, 'unlimited'], [spell('Fly'), 4, 'daily'], [spell('Haste'), 3, 'daily'],
        ]);
        const known = character.spellcasting!.knownSpells;
        expect(known.filter(id => [spell('Fly'), spell('Haste')].includes(id))).toEqual([]);

        const after = spendItemGrantedSpell(character, entries[1].castItemKey!, spell('Fly'));
        expect(getItemGrantedSpellEntries(after).map(e => e.castsLeft)).toEqual([999, 0, 0]);
    });

    it('lo stesso incantesimo ripetuto è un\'altra riga con i suoi usi; l\'elemento dell\'evocazione sta sulla riga', () => {
        register({
            casts: [
                { spellId: spell('Heal'), rank: 4, frequency: 'daily', uses: 2 },
                { spellId: spell('Heal'), rank: 2, frequency: 'daily', uses: 2 },
                { spellId: spell('Summon Elemental'), rank: 5, frequency: 'daily', summonElement: 'earth' },
            ],
        });
        const character = wizard();
        const entries = getItemGrantedSpellEntries(character);
        expect(entries.map(e => [e.spellId, e.rank, e.castsLeft, e.summonElement]).sort()).toEqual([
            [spell('Heal'), 2, 2, undefined], [spell('Heal'), 4, 2, undefined], [spell('Summon Elemental'), 5, 1, 'earth'],
        ].sort());
        const second = entries.find(e => e.rank === 2)!;
        const after = getItemGrantedSpellEntries(spendItemGrantedSpell(character, second.castItemKey!, second.spellId, second.useKey!));
        expect([after.find(e => e.rank === 4)!.castsLeft, after.find(e => e.rank === 2)!.castsLeft]).toEqual([2, 1]);
    });

    it('una runa che lancia non dà righe come oggetto portato', () => {
        register({ rune: { host: 'weapon', id: 'flickering' } });
        expect(SPELL_GRANTING_ITEMS[host().id].rune).toEqual({ host: 'weapon', id: 'flickering' });
        expect(getItemGrantedSpellEntries(wizard())).toEqual([]);
    });

    it('un oggetto investito dà le righe solo da investito', () => {
        register({ invested: true });
        expect(getItemGrantedSpellEntries(wizard())).toEqual([]);
        expect(getItemGrantedSpellEntries(wizard({ invested: true }))).toHaveLength(3);
    });
});

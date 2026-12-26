import { describe, expect, it } from 'vitest';
import type { Character, EquippedItem } from '../types';
import { getGear } from '../data';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { getAllSpellGrantingItems } from '../data/spellGrantingItems';
import { incantesimo, personaggio, talento } from '../pages/personaggioTestUtils';
import { applyClassSpecializationSelection } from './characterSelections';
import { prepareCharacterUpdate as update } from './characterUpdate';
import { getEffectiveRepertoire } from './esotericPolymath';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getSpellPrintData } from './printSpells';
import { exemplarValuesFor } from './sorcererCrossblood';

const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));

// Only choices that enter knownSpells. Resonant powers require a second invested item.
function itemGrants() {
    const wayfinder = getGear().find(g => g.name === 'Wayfinder')!;
    return getAllSpellGrantingItems().filter(item => !item.listOnly).flatMap(({ id, name, choices }) =>
        choices.flatMap(choice => !choice.spellId ? [] : [choice.spellId, ...(choice.extraSpellIds ?? [])]
            .filter(spell => !choice.listOnlySpells?.includes(spell))
            .map(spell => {
                const equipment: EquippedItem[] = [{ id, name, bulk: 0, invested: true, spellGrant: { selectedChoice: choice.value } }];
                if (choice.spellUses?.[spell]?.resonant) {
                    equipment[0].affixedTo = 'wf';
                    equipment.push({ id: wayfinder.id, name: wayfinder.name, bulk: 0, invested: true, instanceId: 'wf' });
                }
                return { spell, equipment };
            })));
}

function* classChoices(base: Character) {
    for (const option of getSpecializationsForClass(base.classId).flatMap(s => s.options)) {
        const variants = exemplarValuesFor(option.id.replace(/^bloodline_/, ''));
        for (const sorcererExemplar of [undefined, ...variants]) {
            const select = (c: Character) => update({ ...applyClassSpecializationSelection(c, option.id), sorcererExemplar });
            yield { option, sorcererExemplar, select };
        }
    }
}

describe('concessioni di classe e oggetto con lo stesso incantesimo', () => {
    it('tutte le coppie, in entrambi gli ordini, al cambio di livello e alla riapertura', () => {
        const items = itemGrants();
        const pairs = new Set<string>();
        for (const name of ['Psychic', 'Sorcerer', 'Oracle', 'Bard', 'Witch', 'Magus']) {
            const base = personaggio(name, { level: 10 });
            const noChoice = getEffectiveRepertoire(update({ ...base, level: 20 }));
            for (const { option, sorcererExemplar, select } of classChoices(base)) {
                // Reference repertoires built without equipment, independently at each level.
                const chosen = select(base);
                const grants = getEffectiveRepertoire(select({ ...base, level: 20 }));
                const atTen = getEffectiveRepertoire(chosen);
                const atOne = getEffectiveRepertoire(select({ ...base, level: 1 }));
                for (const { spell, equipment } of items.filter(i => grants.includes(i.spell))) {
                    const label = [name, option.name, sorcererExemplar, equipment[0].name, spell].join(' ');
                    pairs.add([option.id, equipment[0].id, spell].join('/'));
                    const check = (c: Character, step: string, expected = atTen) => {
                        const shared = expected.includes(spell);
                        expect.soft({
                            repertoire: getEffectiveRepertoire(c).filter(id => id === spell).length,
                            itemOnly: c.spellcasting!.itemGrantedSpells?.includes(spell),
                        }, label + ' / ' + step).toEqual({ repertoire: shared ? 1 : 0, itemOnly: !shared && c.equipment.length > 0 });
                    };
                    const both = select(update({ ...base, equipment }));
                    check(both, 'oggetto prima');
                    const after = update({ ...chosen, equipment });
                    check(after, 'oggetto dopo');
                    const low = update({ ...after, level: 1 });
                    check(low, 'discesa', atOne);
                    check(update({ ...low, level: 10 }), 'risalita');
                    const start = select({ ...base, level: 1, equipment });
                    check(update({ ...start, level: 10 }), 'oggetto dal primo');
                    const saved = reopen(both);
                    check(saved, 'ricarica');
                    check(update({ ...saved, equipment: [] }), 'oggetto tolto');
                    // Some grants arrive later than 10th (Laughing Shadow grants Translocate at 13th).
                    const high = update({ ...after, level: 20 });
                    check(high, 'livello massimo', grants);
                    check(update({ ...high, equipment: [] }), 'oggetto tolto al massimo', grants);
                    check(update({ ...high, level: 1 }), 'discesa dal massimo', atOne);
                    check(update({ ...high, classSpecializationId: undefined, sorcererExemplar: undefined }), 'scelta tolta', noChoice);
                }
            }
        }
        expect(pairs.size).toBeGreaterThanOrEqual(52);
    }, 60000);

    it('Psichico dal 1° al 5°: Presagio ha un posto di 2° e un uso della pietra anche riaprendo il vecchio salvataggio', () => {
        const id = incantesimo('Augury');
        const equipment = itemGrants().find(i => i.spell === id)!.equipment;
        const low = personaggio('Psychic', { level: 1, psychicConsciousMind: 'the-infinite-eye', equipment });
        expect(low.spellcasting?.itemGrantedSpells).toContain(id);
        const high = update({ ...low, level: 5 });
        const stale = { ...high.spellcasting!, itemGrantedSpells: [id], grantedSpells: high.spellcasting!.grantedSpells?.filter(s => s !== id) };
        for (const c of [high, reopen({ ...high, spellcasting: stale })]) {
            const print = getSpellPrintData(c);
            expect(print.entries[0].ranks.find(r => r.rank === 2)).toMatchObject({ knownCount: 1, spells: [{ spell: { id } }] });
            expect(print.itemSpells).toMatchObject([{ spell: { id }, left: 1 }]);
        }
    });

    it('il Magus conserva Translocate imparato prima dello studio e del mantello', () => {
        const id = incantesimo('Translocate');
        const base = personaggio('Magus', { level: 12 }, c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [id] } }));
        const pg = update({ ...base, classSpecializationId: 'study_laughing_shadow', level: 13,
            equipment: itemGrants().find(i => i.spell === id)!.equipment });
        expect(pg.spellcasting?.grantedSpells).not.toContain(id);
        expect(getEffectiveRepertoire(update({ ...reopen(pg), level: 12, equipment: [] }))).toContain(id);
    });

    it('Evoluzione Arcana aggiunge Snowball anche dopo l’investitura e lo restituisce al solo oggetto al 3°', () => {
        const id = incantesimo('Snowball');
        const equipment = itemGrants().find(i => i.spell === id)!.equipment;
        const base = personaggio('Sorcerer', { level: 8, classSpecializationId: 'bloodline_imperial', equipment });
        const pg = update({ ...base, feats: [...base.feats, { ...talento('Arcane Evolution', 4), choiceMap: { dailySpell: id } }] });
        const low = update({ ...pg, level: 3 });
        expect(low.spellcasting?.itemGrantedSpells).toContain(id);
        for (const c of [pg, reopen(pg), update({ ...low, level: 8 }), update({ ...pg, equipment: [] })]) {
            expect.soft(getEffectiveRepertoire(c)).toContain(id);
            expect.soft(c.spellcasting?.itemGrantedSpells).not.toContain(id);
        }
    });
});

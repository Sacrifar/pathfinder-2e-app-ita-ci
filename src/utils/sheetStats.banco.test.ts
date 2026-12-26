import { expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getBardMuseSpell } from '../data/classGrantedSpells';
import { recalculateCharacter } from './characterRecalculator';
import { getReachedClassFeatures } from './activeRules';
import { getDedicationSpellcastingList } from './dedicationSpellcasting';
import { getSpellsKnownLimits } from './spellListData';
import { isSignatureSpell } from './spellHeightening';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';
import { getAC } from './sheetStats';
import { getEmptySpellCount } from './spellOffers';
import { addBrowserSpellTo, addHeightenedVersionOf } from './spellsPanelState';
import { getSpellPrintData } from './printSpells';
import { getSpells } from '../data';
import { getAvailableSpellsForDeepLore } from './deepLore';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { makePrintTranslator } from './printSheet';

function sheet(name: string, changes: Partial<Character>) {
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(name)!, ...changes } as Character);
}

it.each(['int', 'cha'] as const)('Psichico ignora la chiave %s del vecchio racket', key => {
    const c = sheet('Rogue', { level: 2, classSpecializationId: 'racket_thief',
        feats: [{ featId: 'psychic-dedication', level: 2, source: 'class' }],
        abilityBaseScores: { int: key === 'int' ? 12 : 14, cha: 14 },
        abilityBoosts: { ancestry: [], background: [], class: key, free: [], levelUp: {} } });
    expect(getDedicationSpellcastingList(c)[0].keyAbility).toBe(key === 'int' ? 'cha' : 'int');
});

it('Vendicatore senza Attacco a Sorpresa dal primo livello', () => {
    const features = (classSpecializationId: string) => getReachedClassFeatures(sheet('Rogue', { classSpecializationId, level: 1 })).map(f => f.slug);
    expect(features('racket_thief')).toContain('surprise-attack');
    expect(features('racket_avenger')).not.toContain('surprise-attack');
});

it('Psichico qualificato con Carisma anche quando Int raggiunge e supera Car', () => {
    for (const level of [1, 10, 15, 1]) {
        const c = sheet('Rogue', { level, classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'psychic',
            abilityBaseScores: { cha: 14 }, abilityBoosts: { ancestry: [], background: [], class: 'dex', free: [], levelUp: { 5: ['int'], 10: ['int'], 15: ['int'] } } });
        expect(getDedicationSpellcastingList(c)[0].keyAbility).toBe('cha');
    }
});

function deepLoreRepertoire() {
    const pg = sheet('Bard', { level: 18, classSpecializationId: 'muse_enigma', feats: [{ featId: 'deep-lore', source: 'class', level: 18 }] });
    const limit = getSpellsKnownLimits(pg, [])[2];
    const base = getSpells().find(s => s.name === 'Soothe')!.id;
    const spells = getAvailableSpellsForDeepLore(pg, 2);
    const c = { ...pg, spellcasting: { ...pg.spellcasting!, spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 } },
        knownSpells: [base, ...spells.slice(0, limit - 2).map(s => s.id)] } };
    const add = (ch: Character) => addBrowserSpellTo(ch, spells[limit], {
        activeSubTab: 'class', browserTarget: 'class', browserArchetypeSlug: null, slotMode: false,
        browserMiraculous: false, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, altMode: null,
    });
    const box = getFeaturePlanChoices(c, { t: makePrintTranslator('en'), language: 'en', getName: e => e.name }).find(b => b.id === 'deep-lore-2')!;
    const choose = (ch: Character) => box.select(ch, spells[limit - 1].id);
    const count = (ch: Character) => getSpellPrintData(ch).entries[0].ranks.find(r => r.rank === 2)?.knownCount;
    return { c, limit, base, add, choose, count };
}

it.each([true, false])('R5 Deep Lore prima del potenziamento %s', first => {
    const { c, limit, base, add, choose, count } = deepLoreRepertoire();
    const start = first ? choose(c) : c;
    expect(addHeightenedVersionOf(add(start), base, 2)).toBeUndefined();
    const heightened = addHeightenedVersionOf(start, base, 2)!;
    expect(add(heightened)).toBe(heightened);
    const full = first ? heightened : choose(heightened);
    expect(count(full)).toBe(limit);
    expect(add(full)).toBe(full);
});

it('R22 un potenziamento senza base libera la riga anche nel selettore', () => {
    const { c, limit, base, add, choose, count } = deepLoreRepertoire();
    const full = choose(addHeightenedVersionOf(c, base, 2)!);
    const sc = full.spellcasting!;
    const removed = { ...full, spellcasting: { ...sc, knownSpells: sc.knownSpells.filter(id => id !== base) } };
    expect(count(removed)).toBe(limit - 1);
    expect(count(add(removed))).toBe(limit);
});

it.each([true, false])('Deep Lore riserva la scelta dedicata, repertorio completo prima %s', full => {
    const pg = sheet('Bard', { level: 18, feats: [{ featId: 'deep-lore', source: 'class', level: 18 }] });
    const limit = getSpellsKnownLimits(pg, [])[2];
    const spells = getAvailableSpellsForDeepLore(pg, 2);
    const ids = spells.slice(0, limit).map(s => s.id);
    const add = (ch: Character, index: number) => addBrowserSpellTo(ch, spells[index], {
        activeSubTab: 'class', browserTarget: 'class', browserArchetypeSlug: null, slotMode: false,
        browserMiraculous: false, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, altMode: null,
    });
    const c = { ...pg, spellcasting: { ...pg.spellcasting!, spellSlots: { 2: { max: 3, used: 0 } },
        knownSpells: ids.slice(0, full ? limit - 1 : limit - 2) } };
    const empty = (ch: Character) => getEmptySpellCount(ch, 2, limit, ch.spellcasting!.knownSpells.length);
    expect(empty(c)).toBe(full ? 0 : 1);
    if (full) expect(add(c, limit)).toBe(c);
    const box = getFeaturePlanChoices(c, { t: makePrintTranslator('en'), language: 'en', getName: e => e.name }).find(b => b.id === 'deep-lore-2')!;
    const chosen = box.select(c, ids[limit - 1]);
    expect(empty(chosen)).toBe(full ? 0 : 1);
    const filled = full ? chosen : add(chosen, limit - 2);
    expect(filled.spellcasting!.knownSpells).toHaveLength(limit);
    expect(add(filled, limit)).toBe(filled);
    expect(empty(filled)).toBe(0);
    expect(recalculateCharacter({ ...filled, feats: [] }).spellcasting!.knownSpells).toEqual(ids.slice(0, -1));
});

it.each(['deep-lore', 'iTtnN49D8ZJ2Ilur'])('Deep Lore %s aggiunge solo un posto per rango lanciabile', featId => {
    for (const level of [17, 18, 19, 20]) {
        const c = sheet('Bard', { level, feats: [{ featId, source: 'class', level: 18 }] });
        const before = getSpellsKnownLimits({ ...c, feats: [] }, []);
        const after = getSpellsKnownLimits(c, []);
        for (let rank = 1; rank <= 10; rank++) {
            expect((after[rank] ?? 0) - (before[rank] ?? 0)).toBe(level >= 18 && rank <= Math.ceil(level / 2) ? 1 : 0);
        }
    }
});

it.each(['ultimate-polymath', 'QSBuAkJ5GMLcuZg9'])('Ultimate Polymath %s include la magia della musa', featId => {
    const c = sheet('Bard', { level: 20, classSpecializationId: 'muse_polymath', feats: [{ featId, source: 'class', level: 20 }] });
    const id = getBardMuseSpell(c)!;
    expect(id).toBe('xqmHD8JIjak15lRk');
    expect(c.spellcasting?.knownSpells).not.toContain(id);
    expect(isSignatureSpell({ ...c, level: 19 }, id)).toBe(false);
    expect(isSignatureSpell(c, id)).toBe(true);
});

it.each(['petrified', 'dTwPJuKgBQCMxixg'])('Pietrificato %s sostituisce la CA fino alla rimozione', id => {
    const c = sheet('Rogue', { level: 15, conditions: [{ id, value: 0 }, { id: 'frightened', value: 2 }],
        buffs: [{ id: 'cover', name: 'Cover', selector: 'ac', type: 'circumstance', bonus: 2 }] });
    const ac = (ch: Character) => getAC(ch, calculateConditionPenalties(getEffectiveConditions(ch)));
    expect(ac(c)).toBe(9);
    expect(ac({ ...c, conditions: c.conditions.slice(1) })).toBeGreaterThan(9);
});

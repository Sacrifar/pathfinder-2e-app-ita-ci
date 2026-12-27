/**
 * Il costruttore di riferimento segue il percorso della UI: l'armatura passa da `equipArmorFromInventory`
 * (acBonus/dexCap li imposta quella funzione, non sono scritti a mano) e il PG nasce con le scelte della spec.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { buildReference, findArmorData } from './buildReference';
import { expectedFor, gearAt } from './oracle';
import { readSheet } from './readSheet';
import type { ReferenceSpec } from './referenceSpec';
import fighter from './specs/fighter';

/** PG finto: stessa forma di una spec, ma con armatura piena e una sola voce di equipaggiamento. */
const fake: ReferenceSpec = {
    ...fighter,
    id: 'fake',
    gear: { 1: { armor: { name: 'Full Plate', category: 'heavy', acBonus: 6, dexCap: 0, checkPenalty: -3, strengthMod: 4, potency: 2, resilient: 1 } } },
    anchors: {},
};

afterEach(() => { vi.restoreAllMocks(); });

describe('buildReference', () => {
    it('equipaggia l\'armatura come la UI: id, voce di inventario con le rune, acBonus e dexCap dai dati', () => {
        vi.spyOn(console, 'log').mockImplementation(() => undefined);
        const ch = buildReference(fake, 1);
        const data = findArmorData(fake.gear[1].armor!);
        expect(ch.equippedArmor).toBe(data.id);
        expect(ch.armorClass.acBonus).toBe(data.acBonus);
        expect(ch.armorClass.dexCap).toBe(data.dexCap);
        const entry = ch.equipment.find(e => e.id === data.id)!;
        expect(ch.equippedArmorInstanceId).toBe(entry.instanceId);
        expect(entry.runes).toEqual({ potencyRune: 2, resilientRune: 1 });
        // le caratteristiche vengono dagli aumenti della spec e la classe è risolta per nome
        expect(ch.abilityScores).toMatchObject({ str: 16, dex: 14, con: 12, wis: 12, int: 10, cha: 10 });
        expect(ch.level).toBe(1);
    });

    it('penalità di armatura sulle abilità: piena (soglia For +4) con For +3 toglie 3 alle prove di For/Des, non alle altre', () => {
        vi.spyOn(console, 'log').mockImplementation(() => undefined);
        const ch = buildReference(fake, 1);
        const sheet = readSheet(ch);
        const expected = expectedFor(fake, 1).skills;
        // Athletics: For +3, addestrato 1+2, penalità -3 = 3; Stealth (Des +2, non addestrato): 2 - 3 = -1; Survival (Sag) senza penalità
        expect(expected.athletics.value).toBe(3 + 3 - 3);
        expect(expected.stealth.value).toBe(2 - 3);
        for (const name of ['athletics', 'acrobatics', 'stealth', 'thievery', 'survival', 'arcana']) {
            expect(sheet.skills[name], name).toBe(expected[name].value);
        }
        // Al 5° livello For è +4 (soglia raggiunta): nessuna penalità, Athletics esperta (aumento al 3°) = 4 + (5 + 4)
        expect(expectedFor(fake, 5).skills.athletics.value).toBe(13);
        expect(readSheet(buildReference(fake, 5)).skills.athletics).toBe(13);
    });

    it('usa l\'equipaggiamento con la chiave più alta ≤ livello e non muta la spec', () => {
        expect(gearAt(fighter, 7).armor?.potency).toBe(1);
        expect(gearAt(fighter, 20).armor?.name).toBe('Full Plate');
        expect(gearAt(fighter, 0)).toEqual({});
        const before = JSON.stringify(fighter);
        vi.spyOn(console, 'log').mockImplementation(() => undefined);
        buildReference(fighter, 10);
        expect(JSON.stringify(fighter)).toBe(before);
    });

    it('ogni chiamata dà un oggetto nuovo (nessuno stato di modulo)', () => {
        vi.spyOn(console, 'log').mockImplementation(() => undefined);
        const a = buildReference(fighter, 5);
        const b = buildReference(fighter, 5);
        expect(a).not.toBe(b);
        expect(a.equipment).not.toBe(b.equipment);
        expect(a.hitPoints.max).toBe(b.hitPoints.max);
    });
});

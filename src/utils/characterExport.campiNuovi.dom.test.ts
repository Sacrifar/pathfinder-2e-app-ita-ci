// @vitest-environment happy-dom
/**
 * Casi mai coperti (2026-12-03), caso 3: giro esporta → importa del JSON con i campi nuovi, per il percorso vero dell'app
 * (`withUsedCustomDefinitions` + `JSON.stringify` di `exportCharacterAsJSON`, poi `importCharacterFromJSON` con un File e `prepareImportedCharacter`):
 * Trick Magic Item (`EquippedItem.trick`), cariche messe da un altro sul bastone (`staff.external`), Variante mortale e mazzo dei critici.
 * Nessun campo perso, nessun valore non valido che passa, nessun `undefined` scritto.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { importCharacterFromJSON, prepareImportedCharacter, withUsedCustomDefinitions } from './characterExport';

const exported = (character: Character) => JSON.stringify(withUsedCustomDefinitions(character), null, 2);
const reimport = async (text: string) => prepareImportedCharacter(await importCharacterFromJSON(new File([text], 'pg.json', { type: 'application/json' })));

const base = createEmptyCharacter();
const character: Character = {
    ...base, id: 'pg-trick', name: 'Ladra', level: 5,
    variantRules: { ...base.variantRules, criticalDeck: true, criticalDeckDeadly: true },
    criticalDeck: { hit: [3, 7], fumble: [12], last: { kind: 'fumble', number: 12, column: 'melee' } },
    feats: [{ featId: 'trick-magic-item', level: 2, source: 'skill', slotType: 'skill' }],
    equipment: [
        { id: 'staff', instanceId: 's1', name: 'Staff of Fire (Greater)', bulk: 1, quantity: 1, staff: { spent: 1, external: { max: 3 } }, trick: { ready: true } },
        { id: 'wand', instanceId: 'w1', name: 'Magic Wand (1st-Rank Spell)', bulk: 0, quantity: 1, wand: { spellId: 'x' }, trick: { failed: true } },
        { id: 'scroll', instanceId: 'p1', name: 'Scroll of 1st-rank Spell', bulk: 0, quantity: 2, scroll: { spellId: 'y' }, trick: { locked: true } },
    ],
} as Character;

describe('JSON: esporta e reimporta i campi nuovi', () => {
    it('trick, staff.external, Variante mortale, mazzo e talento tornano uguali', async () => {
        const back = await reimport(exported(character));
        expect(back.id).not.toBe(character.id);
        expect(back.variantRules.criticalDeck).toBe(true);
        expect(back.variantRules.criticalDeckDeadly).toBe(true);
        expect(back.criticalDeck).toEqual(character.criticalDeck);
        expect(back.feats).toEqual(character.feats);
        expect(back.equipment.map(i => ({ id: i.id, staff: i.staff, trick: i.trick, quantity: i.quantity }))).toEqual([
            { id: 'staff', staff: { spent: 1, external: { max: 3 } }, trick: { ready: true }, quantity: 1 },
            { id: 'wand', staff: undefined, trick: { failed: true }, quantity: 1 },
            { id: 'scroll', staff: undefined, trick: { locked: true }, quantity: 2 },
        ]);
        // Le chiavi `undefined` che la migrazione mette sugli oggetti (`magical`, `runes`, `customization`) non arrivano mai a un file né a Firestore:
        // l'esportazione e il salvataggio cloud passano da JSON.stringify (salvataggio cloud: firebaseSync.test, «nessun undefined nel documento»).
        // Un secondo giro dà lo stesso file
        expect(JSON.parse(exported(back)).equipment).toEqual(JSON.parse(exported({ ...character, equipment: back.equipment })).equipment);
        expect(exported(back)).not.toContain('undefined');
    });

    it('un file modificato a mano: valori non validi scartati (trick non booleano, cariche negative, Variante mortale non booleana)', async () => {
        const raw = JSON.parse(exported(character)) as Record<string, unknown> & { equipment: Array<Record<string, unknown>>; variantRules: Record<string, unknown> };
        raw.variantRules.criticalDeckDeadly = 'sì';
        raw.equipment[0].trick = { ready: 'yes', locked: true };
        raw.equipment[0].staff = { spent: 1, external: { max: -4 } };
        raw.equipment[1].trick = { failed: 1 };
        const back = await reimport(JSON.stringify(raw));
        expect(back.variantRules.criticalDeckDeadly).toBeUndefined();
        expect(back.equipment[0].trick).toEqual({ locked: true });
        // non preparato e senza cariche valide di un altro: nessuno stato del bastone (cleanStaff)
        expect(back.equipment[0].staff).toBeUndefined();
        expect('trick' in back.equipment[1]).toBe(false);
    });
});

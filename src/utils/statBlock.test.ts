import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Character } from '../types';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { generateStatBlock } from './statBlock';
import { getAC, getPerceptionMod } from './sheetStats';
import { calculateSavingThrow } from './pf2e-math';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';
import { getRecomposedItemName } from './inventoryData';
import { formatBulk } from './bulk';
import { getBulkReader } from './encumbrance';
import { recalculateCharacter } from './characterRecalculator';

/* QA E1-8, «Copia blocco statistiche»: CA 10, PF «28/19» e solo i primi 10 oggetti. I numeri devono essere quelli della scheda
 * ricalcolata: qui il valore atteso viene dalle stesse funzioni che il layout della scheda chiama (DesktopCharacterLayout). */

const load = (file: string): Character => {
    const raw = JSON.parse(readFileSync(resolve(process.cwd(), 'scripts/qa/fixtures', file), 'utf8'));
    return recalculateCharacter(prepareStoredCharacter(Array.isArray(raw) ? raw[0] : raw));
};
const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
const sheetNumbers = (c: Character) => {
    const penalties = calculateConditionPenalties(getEffectiveConditions(c));
    return {
        ac: getAC(c, penalties),
        perception: signed(getPerceptionMod(c, penalties)),
        fort: signed(calculateSavingThrow(c, 'fortitude')),
        ref: signed(calculateSavingThrow(c, 'reflex')),
        will: signed(calculateSavingThrow(c, 'will')),
    };
};
const expectSheetNumbers = (c: Character) => {
    const text = generateStatBlock(c);
    const sheet = sheetNumbers(c);
    expect(text).toContain(`**HP** ${c.hitPoints.current}/${c.hitPoints.max}\n`);
    expect(text).toContain(`**AC** ${sheet.ac} **Perception** ${sheet.perception}\n`);
    expect(text).toContain(`**Fort** ${sheet.fort}   **Ref** ${sheet.ref}   **Will** ${sheet.will}\n`);
    expect(text).toContain(`**Speed** ${c.speed.land} feet\n`);
};

describe('blocco statistiche: i numeri della scheda', () => {
    it.each([
        'Q17c-inventore-L20.json',
        'Q07-campione-zelo-L16.json',
        'A-guerriero-rune-incorporate-L5.json',
        'Q08-cinetista-body-of-air-L14.json',
        'automa-L10.json',
    ])('%s: PF, CA, Percezione, tiri salvezza e Velocità', file => expectSheetNumbers(load(file)));

    it('la CA e i PF non sono quelli di base (10 + Des; stirpe + classe + Cos)', () => {
        const c = load('Q07-campione-zelo-L16.json');
        expect(sheetNumbers(c).ac).toBeGreaterThanOrEqual(30);
        expect(c.hitPoints.max).toBeGreaterThanOrEqual(200);
        expectSheetNumbers(c);
    });

    it('con le condizioni attive valgono i totali che la scheda mostra', () => {
        const base = load('Q07-campione-zelo-L16.json');
        const afraid = recalculateCharacter({ ...base, conditions: [{ id: 'frightened', value: 2 }] } as Character);
        expect(sheetNumbers(afraid).ac).toBe(sheetNumbers(base).ac - 2);
        expectSheetNumbers(afraid);
    });

    it.each(['Q08-cinetista-body-of-air-L14.json', 'automa-L10.json'])('%s: tutti gli oggetti, non solo i primi 10', file => {
        const c = load(file);
        expect(c.equipment.length).toBeGreaterThan(10);
        const lines = generateStatBlock(c).split('\n').filter(l => l.startsWith('• '));
        // Bulk as the inventory row writes it: a spare armor in the pack weighs 1 more than the listed one (QA n260)
        const bulkOf = getBulkReader(c);
        expect(lines).toEqual(c.equipment.map(e => `• ${getRecomposedItemName(e, 'en')} (Bulk ${formatBulk(bulkOf.unit(e), '-')})${(e.quantity ?? 1) > 1 ? ` ×${e.quantity}` : ''}`));
    });

    it('le pile dicono la quantità, come la riga dello zaino; un oggetto solo non ha numero', () => {
        const item = (name: string, quantity: number | undefined) => ({ id: `custom-${name}`, instanceId: name, name, bulk: 0.1, quantity, invested: false, worn: false });
        const text = generateStatBlock({
            ...load('Q07-campione-zelo-L16.json'),
            equipment: [item('Rations', 2), item('Potion', 3), item('Rope', 1), item('Lamp', undefined)],
        } as unknown as Character);
        expect(text.split('\n').filter(l => l.startsWith('• '))).toEqual([
            '• Rations (Bulk L) ×2', '• Potion (Bulk L) ×3', '• Rope (Bulk L)', '• Lamp (Bulk L)',
        ]);
    });

    it('l’ingombro si legge come nell’inventario della scheda: «L» per il leggero, «-» per nessuno', () => {
        const item = (name: string, bulk: number) => ({ id: `custom-${name}`, instanceId: name, name, bulk, invested: false, worn: false });
        const text = generateStatBlock({
            ...load('Q07-campione-zelo-L16.json'),
            equipment: [item('Nothing', 0), item('Light', 0.1), item('Two light', 0.2), item('One', 1), item('One and a bit', 1.1)],
        } as unknown as Character);
        expect(text.split('\n').filter(l => l.startsWith('• '))).toEqual([
            '• Nothing (Bulk -)', '• Light (Bulk L)', '• Two light (Bulk 2 L)', '• One (Bulk 1)', '• One and a bit (Bulk 1; 1 L)',
        ]);
    });
});

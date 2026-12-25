/**
 * L5-8c: livelli di passaggio. I test dei PG di riferimento guardano solo i livelli 1/5/10/20, quindi un grado che cambia a 3, 7, 9, 11, 13, 15, 17 o 19
 * (Shared Vigilance, Unassailable Soul, Twin Juggernauts, Defensive Robes, Burnished Armor...) potrebbe sbagliare passo senza che nessuno se ne accorga
 * (es. Tempra maestra al 13° invece dell'11°: a 10 e a 20 la scheda coincide comunque). Qui le spec `summoner` ed `exemplar` si confrontano con
 * l'oracolo (formule delle regole, passi di rango copiati dal manuale nella spec) ai livelli intermedi in cui un passo cambia.
 * Una divergenza nota si dichiara in `spec.known` con quel livello (stesso ratchet degli altri test di riferimento).
 */
import { describe, it, beforeAll, vi } from 'vitest';
import type { Character } from '../../types';
import { buildReference, findWeaponData } from './buildReference';
import { expectedFor, gearAt } from './oracle';
import type { Expected } from './oracle';
import { checkField } from './ratchet';
import { readSheet } from './readSheet';
import type { SheetReading } from './readSheet';
import type { KnownField, ReferenceSpec } from './referenceSpec';
import summoner from './specs/summoner';
import exemplar from './specs/exemplar';

// Livelli in cui cambia un passo di rango o di danno: Evocatore 3, 7, 9, 11, 13, 15, 17, 19; Esemplare 7, 9, 13, 15, 17, 19
const BOUNDARIES: Array<[ReferenceSpec, number[]]> = [
    [summoner, [3, 7, 9, 11, 13, 15, 17, 19]],
    [exemplar, [7, 9, 13, 15, 17, 19]],
];

function quietly<T>(fn: () => T): T {
    const spies = (['log', 'info', 'warn'] as const).map(k => vi.spyOn(console, k).mockImplementation(() => undefined));
    try { return fn(); } finally { spies.forEach(s => s.mockRestore()); }
}

describe.each(BOUNDARIES.flatMap(([spec, levels]) => levels.map(level => [spec, level] as const)))('PG di riferimento $0.id ai livelli di passaggio: livello %i', (spec, level) => {
    let character: Character;
    let sheet: SheetReading;
    let expected: Expected;
    beforeAll(() => {
        quietly(() => {
            character = buildReference(spec, level);
            const weapon = gearAt(spec, level).weapon;
            const entry = weapon ? character.equipment.find(e => e.id === findWeaponData(weapon).id) : undefined;
            sheet = readSheet(character, weapon && entry ? { gear: weapon, entry } : undefined);
            expected = expectedFor(spec, level);
        });
    });
    const check = (field: KnownField, sheetValue: number | string | undefined, oracle: Expected[keyof Expected] | number | string | undefined) =>
        checkField({ specId: spec.id, level, known: spec.known }, field, sheetValue, oracle as never);

    it('difese, Percezione e CD di classe = oracolo', () => {
        check('ac', sheet.ac, expected.ac);
        check('hp', sheet.hp, expected.hp);
        check('fortitude', sheet.fortitude, expected.fortitude);
        check('reflex', sheet.reflex, expected.reflex);
        check('will', sheet.will, expected.will);
        check('perception', sheet.perception, expected.perception);
        check('classDC', sheet.classDC, expected.classDC);
    });

    it('gradi di competenza = passi del manuale', () => {
        check('rank:perception', sheet.ranks.perception, expected.ranks.perception);
        check('rank:fortitude', sheet.ranks.fortitude, expected.ranks.fortitude);
        check('rank:reflex', sheet.ranks.reflex, expected.ranks.reflex);
        check('rank:will', sheet.ranks.will, expected.ranks.will);
        check('rank:classDC', sheet.ranks.classDC, expected.ranks.classDC);
        check('rank:armor', sheet.ranks.armor, expected.ranks.armor);
        for (const c of ['unarmored', 'light', 'medium', 'heavy'] as const) check(`rank:armor:${c}`, sheet.ranks.armorByCategory[c], expected.ranks.armorByCategory[c]);
        for (const c of ['simple', 'martial', 'advanced', 'unarmed'] as const) check(`rank:weapon:${c}`, sheet.ranks.weaponByCategory[c], expected.ranks.weaponByCategory[c]);
    });

    it('colpire e danno con l\'arma del PG-tipo (specializzazione dal livello del manuale)', () => {
        check('attack', sheet.attack, expected.attack);
        check('damage', sheet.damage, expected.damage);
    });

    if (spec.spellTable) {
        it('incantesimi: grado, CD e attacco; slot per rango e trucchetti = tabella', () => {
            check('spell:rank', sheet.spell?.rank, expected.ranks.spell);
            check('spellDC', sheet.spell?.dc, expected.spellDC);
            check('spellAttack', sheet.spell?.attack, expected.spellAttack);
            for (let rank = 1; rank <= 10; rank++) {
                check(`slots:${rank}`, sheet.spellSlots?.slots[rank] ?? 0, expected.spellSlots?.slots[rank] ?? 0);
                check(`repertoire:${rank}`, sheet.repertoire?.[rank] ?? 0, expected.spellSlots?.repertoire?.[rank] ?? 0);
            }
            check('cantrips', sheet.spellSlots?.cantrips, expected.spellSlots?.cantrips);
        });
    }
});

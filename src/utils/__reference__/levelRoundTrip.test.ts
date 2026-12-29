/**
 * C4 (fase 5): invariante del builder, la scheda è anche il builder e il livello sale e scende liberamente.
 * Per ogni spec scoperta (stesso glob di referenceCharacters.test.ts, quindi anche per le classi che arriveranno):
 * costruisce il PG a L20, scende a 10/5/1 cambiando SOLO `level` + `recalculateCharacter` (niente talenti o scelte cancellati),
 * e confronta la scheda con quella del PG costruito direttamente a quel livello; poi risale a 20 e confronta con l'originale.
 *
 * Per confrontare cose confrontabili il PG "diretto" usa lo stesso equipaggiamento di L20 (altrimenti cambierebbe l'armatura)
 * e porta solo gli aumenti e gli aumenti di abilità fino a quel livello (il PG che scende li conserva tutti: il ricalcolo
 * deve ignorare quelli sopra il livello, ed è proprio quello che si prova).
 * Un difetto reale NON si corregge né si maschera qui: si segnala nel report del lotto.
 */
import { describe, it, expect, beforeAll, vi } from 'vitest';
import type { Character } from '../../types';
import { getFeats } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../characterRecalculator';
import { buildReference, findWeaponData } from './buildReference';
import { gearAt } from './oracle';
import { readSheet } from './readSheet';
import type { SheetReading } from './readSheet';
import type { ReferenceSpec } from './referenceSpec';

const specModules = import.meta.glob('./specs/*.ts', { eager: true }) as Record<string, { default: ReferenceSpec }>;
const specs = Object.values(specModules).map(m => m.default);

const TOP = 20;
const DOWN_LEVELS = [10, 5, 1];

function quietly<T>(fn: () => T): T {
    const spies = (['log', 'info', 'warn'] as const).map(k => vi.spyOn(console, k).mockImplementation(() => undefined));
    try { return fn(); } finally { spies.forEach(s => s.mockRestore()); }
}

/** La spec con l'equipaggiamento di L20 a ogni livello e solo le scelte di crescita fino a `level`. */
function specAt(spec: ReferenceSpec, level: number): ReferenceSpec {
    const keepUpTo = <T,>(entries: Partial<Record<number, T>>): Partial<Record<number, T>> =>
        Object.fromEntries(Object.entries(entries).filter(([l]) => Number(l) <= level)) as Partial<Record<number, T>>;
    return {
        ...spec,
        gear: { 1: gearAt(spec, TOP) },
        boosts: { ...spec.boosts, levelUp: keepUpTo(spec.boosts.levelUp) as ReferenceSpec['boosts']['levelUp'] },
        skills: { ...spec.skills, increases: keepUpTo(spec.skills.increases) as Record<number, string> },
    };
}

/** Tutto ciò che la scheda mostra e che deve dipendere solo dal livello (e dalle scelte), più gli slot degli incantesimi. */
function snapshot(spec: ReferenceSpec, character: Character) {
    const weapon = gearAt(spec, TOP).weapon;
    const entry = weapon ? character.equipment.find(e => e.id === findWeaponData(weapon).id) : undefined;
    const sheet: SheetReading = readSheet(character, weapon && entry ? { gear: weapon, entry } : undefined);
    const slots = Object.fromEntries(Object.entries(character.spellcasting?.spellSlots ?? {}).map(([rank, s]) => [rank, (s as { max: number }).max]));
    return { sheet, slots, level: character.level };
}

describe.each(specs)('salita e discesa di livello: $id', spec => {
    let top: Character;
    let direct: Record<number, ReturnType<typeof snapshot>>;
    let chain: Record<number, ReturnType<typeof snapshot>>;
    let finalUp: ReturnType<typeof snapshot>;
    let topSnapshot: ReturnType<typeof snapshot>;

    beforeAll(() => {
        quietly(() => {
            top = buildReference(specAt(spec, TOP), TOP);
            topSnapshot = snapshot(spec, top);
            direct = {};
            chain = {};
            let current = top;
            for (const level of DOWN_LEVELS) {
                direct[level] = snapshot(spec, buildReference(specAt(spec, level), level));
                // Scende dal PG precedente cambiando solo il livello: nessun altro campo viene toccato
                current = recalculateCharacter({ ...current, level });
                chain[level] = snapshot(spec, current);
            }
            current = recalculateCharacter({ ...current, level: TOP });
            finalUp = snapshot(spec, current);
        });
    });

    it.each(DOWN_LEVELS)('scendendo da L20 a L%i la scheda coincide col PG costruito a quel livello', level => {
        expect(chain[level].level).toBe(level);
        // Guardia: il confronto non è banale se i livelli producono davvero schede diverse
        expect(chain[level].sheet.hp, `${spec.id} L${level}: i PF devono differire da quelli di L20`).not.toBe(topSnapshot.sheet.hp);
        expect(chain[level].sheet.mods, `${spec.id} L${level}: modificatori`).toEqual(direct[level].sheet.mods);
        expect(chain[level].sheet.ac, `${spec.id} L${level}: CA`).toBe(direct[level].sheet.ac);
        expect(chain[level].sheet.hp, `${spec.id} L${level}: PF`).toBe(direct[level].sheet.hp);
        expect({
            fortitude: chain[level].sheet.fortitude, reflex: chain[level].sheet.reflex, will: chain[level].sheet.will,
        }, `${spec.id} L${level}: tiri salvezza`).toEqual({
            fortitude: direct[level].sheet.fortitude, reflex: direct[level].sheet.reflex, will: direct[level].sheet.will,
        });
        expect(chain[level].sheet.perception, `${spec.id} L${level}: Percezione`).toBe(direct[level].sheet.perception);
        expect(chain[level].sheet.classDC, `${spec.id} L${level}: CD di classe`).toBe(direct[level].sheet.classDC);
        expect(chain[level].sheet.skills, `${spec.id} L${level}: abilità`).toEqual(direct[level].sheet.skills);
        expect(chain[level].sheet.ranks, `${spec.id} L${level}: gradi di competenza`).toEqual(direct[level].sheet.ranks);
        expect({ attack: chain[level].sheet.attack, damage: chain[level].sheet.damage }, `${spec.id} L${level}: colpire e danno`)
            .toEqual({ attack: direct[level].sheet.attack, damage: direct[level].sheet.damage });
        expect(chain[level].sheet.spell, `${spec.id} L${level}: CD e attacco degli incantesimi`).toEqual(direct[level].sheet.spell);
        expect(chain[level].slots, `${spec.id} L${level}: slot degli incantesimi`).toEqual(direct[level].slots);
    });

    it('risalendo a L20 con le scelte originali la scheda torna uguale all\'originale', () => {
        expect(finalUp.level).toBe(TOP);
        expect(finalUp.sheet).toEqual(topSnapshot.sheet);
        expect(finalUp.slots).toEqual(topSnapshot.slots);
    });
});

/**
 * Un talento preso a un livello > 1 (Toughness al 3°): scendendo sotto quel livello il suo effetto sparisce ma il talento resta in
 * `character.feats` (invariante del builder: mai cancellare per livello), risalendo l'effetto torna.
 * Valori attesi scritti a mano dal manuale (Player Core, talento generico Toughness: "Increase your maximum Hit Points by your level"):
 * PF = àncora del Guerriero + livello, solo dal livello in cui il talento è stato preso.
 */
const TOUGHNESS_TAKEN_AT = 3;
const fighterSpec = specs.find(s => s.id === 'fighter');

if (fighterSpec) {
    describe(`talento di livello ${TOUGHNESS_TAKEN_AT} (Toughness) sul Guerriero: salita e discesa`, () => {
        const spec = fighterSpec;
        const toughness = getFeats().find(f => f.name === 'Toughness');
        const hpOf = (c: Character) => readSheet(c).hp;
        /** PF attesi: àncora a mano del livello + il livello, solo se il talento è già stato preso */
        const expectedHp = (level: number) => spec.anchors[level].hp! + (level >= TOUGHNESS_TAKEN_AT ? level : 0);
        let top: Character;
        let feat: Character['feats'][number];
        let chain: Record<number, Character>;
        let finalUp: Character;

        beforeAll(() => {
            if (!toughness) throw new Error('Toughness non trovato nei dati');
            feat = { featId: toughness.rawId || toughness.id, level: TOUGHNESS_TAKEN_AT, source: 'general', slotType: 'general', choices: [], choiceMap: {} };
            quietly(() => {
                const base = buildReference(specAt(spec, TOP), TOP);
                top = recalculateCharacter({ ...base, feats: [...base.feats, feat] });
                chain = {};
                let current = top;
                for (const level of DOWN_LEVELS) {
                    current = recalculateCharacter({ ...current, level });
                    chain[level] = current;
                }
                finalUp = recalculateCharacter({ ...current, level: TOP });
            });
        });

        it('a L20 i PF includono il bonus del talento (àncora + 20)', () => {
            expect(hpOf(top)).toBe(expectedHp(20));
        });

        it.each(DOWN_LEVELS)('scendendo a L%i i PF seguono il livello e il talento resta tra i talenti', level => {
            expect(hpOf(chain[level]), `L${level}: PF`).toBe(expectedHp(level));
            // Il talento non viene toccato né cancellato dal cambio di livello
            expect(chain[level].feats.find(f => f.featId === feat.featId), `L${level}: il talento è ancora in feats`).toEqual(feat);
        });

        it('sotto il livello del talento (L1) il suo effetto è sparito: PF = àncora senza bonus', () => {
            // Guardia: se il filtro per livello non agisse, qui ci sarebbe àncora + 1
            expect(hpOf(chain[1])).toBe(spec.anchors[1].hp);
            expect(chain[1].feats.some(f => f.featId === feat.featId)).toBe(true);
        });

        it('risalendo a L20 il bonus torna e il talento è lo stesso', () => {
            expect(hpOf(finalUp)).toBe(expectedHp(TOP));
            expect(hpOf(finalUp)).toBe(hpOf(top));
            expect(finalUp.feats.find(f => f.featId === feat.featId)).toEqual(feat);
        });
    });
}

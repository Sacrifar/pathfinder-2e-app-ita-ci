/**
 * Prices of precious material weapons, armor and shields by grade (GM Core, "Precious Material Armor" p. 228,
 * "Precious Material Shields" p. 233, "Precious Material Weapons" p. 240). The listed Price is that of the whole
 * non-magical item, so it replaces the base Price of a plain item; runes are added on top.
 */
import type { MaterialGrade } from '../types/character';

export type MaterialItemKind = 'weapon' | 'armor' | 'shield';

export interface MaterialGradePrice {
    level: number;
    price: number;
}

type Grades = Partial<Record<MaterialGrade, MaterialGradePrice>>;

interface MaterialPriceRow {
    /** `price` + a tenth of it per Bulk */
    weapon: Grades;
    armor: Grades;
    /** Flat prices by shield type */
    buckler: Grades;
    shield: Grades;
    tower?: Grades;
}

const g = (level: number, price: number): MaterialGradePrice => ({ level, price });

const DAWNSILVER: MaterialPriceRow = {
    weapon: { standard: g(11, 1400), high: g(17, 13500) },
    armor: { standard: g(12, 1600), high: g(19, 32000) },
    buckler: { standard: g(8, 400), high: g(16, 8000) },
    shield: { standard: g(8, 440), high: g(16, 8800) },
};
const DUSKWOOD: MaterialPriceRow = { ...DAWNSILVER, tower: { standard: g(8, 560), high: g(16, 11200) } };
const COLD_IRON: MaterialPriceRow = {
    weapon: { low: g(2, 40), standard: g(10, 880), high: g(16, 9000) },
    armor: { low: g(5, 140), standard: g(11, 1200), high: g(18, 20000) },
    buckler: { low: g(2, 30), standard: g(7, 300), high: g(15, 5000) },
    shield: { low: g(2, 34), standard: g(7, 340), high: g(15, 5500) },
};

const ROWS: Record<string, MaterialPriceRow> = {
    adamantine: DAWNSILVER,
    dawnsilver: DAWNSILVER,
    mithral: DAWNSILVER, // legacy id of dawnsilver
    duskwood: DUSKWOOD,
    darkwood: DUSKWOOD, // legacy id of duskwood
    coldIron: COLD_IRON,
    silver: COLD_IRON,
    orichalcum: {
        weapon: { high: g(18, 22500) },
        armor: { high: g(20, 55000) },
        buckler: { high: g(17, 12000) },
        shield: { high: g(17, 13200) },
    },
};

export const MATERIAL_GRADE_ORDER: MaterialGrade[] = ['low', 'standard', 'high'];

function gradesFor(material: string, kind: MaterialItemKind, itemName = ''): Grades | undefined {
    const row = ROWS[material];
    if (!row) return undefined;
    if (kind !== 'shield') return row[kind];
    if (/buckler/i.test(itemName)) return row.buckler;
    return /tower/i.test(itemName) && row.tower ? row.tower : row.shield;
}

/** Grades the official material has for that kind of item (empty: no price table) */
export function officialMaterialGrades(material: string | undefined, kind: MaterialItemKind, itemName?: string): MaterialGrade[] {
    const grades = material ? gradesFor(material, kind, itemName) : undefined;
    return grades ? MATERIAL_GRADE_ORDER.filter(grade => grades[grade]) : [];
}

/**
 * The requested grade if the material has it, else the lowest one (undefined: no price table). An item saved without a
 * grade is worth the lowest: it was bought when these materials had a single, low Price.
 */
export function resolveOfficialGrade(material: string | undefined, grade: MaterialGrade | undefined, kind: MaterialItemKind, itemName?: string): MaterialGrade | undefined {
    const grades = officialMaterialGrades(material, kind, itemName);
    return grade && grades.includes(grade) ? grade : grades[0];
}

/** Grade a new choice starts from: the highest one within the character's level, else the lowest */
export function defaultOfficialGrade(material: string | undefined, level: number, kind: MaterialItemKind, itemName?: string): MaterialGrade | undefined {
    const grades = officialMaterialGrades(material, kind, itemName);
    return [...grades].reverse().find(grade => officialMaterialPrice(material, grade, kind, 0, itemName)!.level <= level) ?? grades[0];
}

/**
 * Price and level of an item of that official material. `bulk` is the listed Bulk of the base item (0.1 = light):
 * items lighter than 1 Bulk count as 1; armor uses its carried Bulk (1 more than worn).
 */
export function officialMaterialPrice(
    material: string | undefined, grade: MaterialGrade | undefined, kind: MaterialItemKind, bulk = 0, itemName?: string,
): MaterialGradePrice | undefined {
    const resolved = resolveOfficialGrade(material, grade, kind, itemName);
    if (!material || !resolved) return undefined;
    const entry = gradesFor(material, kind, itemName)![resolved]!;
    if (kind === 'shield') return entry;
    const priced = kind === 'armor' && bulk >= 1 ? bulk + 1 : Math.max(1, bulk);
    return { level: entry.level, price: entry.price + (entry.price / 10) * priced };
}

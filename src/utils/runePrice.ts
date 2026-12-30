type RuneTable = readonly { value: number | string; price: number }[];
type Grade = number | string | undefined;

export function runePrice(table: RuneTable, grade: Grade): number {
    return table.find(r => r.value === grade)?.price ?? 0;
}

/** GM Core, Upgrading Items. No refund on a downgrade. Restoring a catalog rune is free. */
export function runeUpgradeCost(table: RuneTable, next: Grade, current: Grade, included: Grade): number {
    return Math.max(0, runePrice(table, next) - Math.max(runePrice(table, current), runePrice(table, included)));
}

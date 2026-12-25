/** Keep saved unsupported options visible until removed, without offering them on new items. */
export function selectableEquipmentEntries<T extends { id: string; unsupported?: string }>(
    entries: T[], selectedIds: readonly string[] = [],
): T[] {
    return entries.filter(entry => !entry.unsupported || selectedIds.includes(entry.id));
}

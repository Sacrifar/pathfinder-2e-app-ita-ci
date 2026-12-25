/** Heritages of the picker, split in two groups: the ones of the ancestry and the versatile ones (any ancestry can take them) */
export interface HeritageGroups<T> {
    ancestry: T[];
    versatile: T[];
}

/** A heritage listed in both lists stays in the ancestry group; an id never appears twice */
export const groupHeritages = <T extends { id: string }>(ancestryHeritages: readonly T[], versatileHeritages: readonly T[]): HeritageGroups<T> => {
    const seen = new Set<string>();
    const keep = (h: T) => !seen.has(h.id) && !!seen.add(h.id);
    const ancestry = ancestryHeritages.filter(keep);
    const versatile = versatileHeritages.filter(keep);
    return { ancestry, versatile };
};

/** Name shown in the picker: without the source tag the English data carry («Warden Human (BB)», BB = Battlecry) */
export const heritageDisplayName = (name: string): string => name.replace(/\s*\((?:BB)\)$/, '');

/**
 * Which bonus feats a feat ENTRY of the sheet gave, for the removals. `grantedBy` holds only the granting feat's id, the same
 * for every copy of a repeatable feat: the copy is told apart by the plan key, then by level, slot type and pick.
 */
import type { CharacterFeat } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';

/** Ids a feat may be stored or referenced under (grantedBy holds the slug, featId usually the Foundry _id). */
export function featAliases(featId: string | undefined): string[] {
    if (!featId) return [];
    const f = getFeatById(featId);
    return [featId, ...(f ? [f.id, f.rawId] : [])].filter((x): x is string => !!x);
}

/** The pick of a «gain a feat» choice names `feat` by slug, _id or compendium uuid */
function picks(parent: CharacterFeat, featId: string): boolean {
    const def = getFeatById(featId);
    const names = [featId, def?.id, def?.rawId, def?.name].filter((x): x is string => !!x);
    return Object.values(parent.choiceMap ?? {}).some(v => names.some(n => v === n || v.endsWith(`.${n}`)));
}

/** The copies on the sheet that may have given `entry`: none when its tag names no feat on the sheet, several when they cannot be told apart */
function givers(feats: CharacterFeat[], entry: CharacterFeat): CharacterFeat[] {
    let found = feats.filter(p => p !== entry && featAliases(p.featId).includes(entry.grantedBy!));
    const narrow = (test: (p: CharacterFeat) => boolean) => {
        const next = found.filter(test);
        if (next.length > 0) found = next;
    };
    if (found.length > 1) {
        if (entry.choiceParentId) narrow(p => p.planChoiceId === entry.choiceParentId);
        narrow(p => p.level === entry.level);
        narrow(p => p.slotType === entry.slotType);
        narrow(p => picks(p, entry.featId));
    }
    return found;
}

/**
 * Bonus feats that leave with `roots`: the ones those very copies gave and, in turn, the ones given by these. `goneIds` names a
 * granting feat the caller already took off `feats`. Between copies that cannot be told apart, as many grants stay as the copies
 * that stay can account for.
 */
export function grantsLeavingWith(feats: CharacterFeat[], roots: CharacterFeat[], goneIds: string[] = []): CharacterFeat[] {
    const gone = new Set(goneIds.flatMap(featAliases));
    const leaving = new Set(roots);
    for (let grew = true; grew;) {
        grew = false;
        const unsure = new Map<string, { entries: CharacterFeat[]; copies: CharacterFeat[] }>();
        for (const entry of feats) {
            if (entry.source !== 'bonus' || !entry.grantedBy) continue;
            const copies = givers(feats, entry);
            const lost = copies.filter(p => leaving.has(p)).length;
            if (copies.length > 0 && lost > 0 && lost < copies.length) {
                const key = `${featAliases(entry.grantedBy).sort()[0]}|${featAliases(entry.featId).sort()[0]}|${entry.level}`;
                const group = unsure.get(key) ?? { entries: [], copies };
                group.entries.push(entry);
                unsure.set(key, group);
            } else if (!leaving.has(entry) && (copies.length > 0 ? lost === copies.length : gone.has(entry.grantedBy))) {
                leaving.add(entry);
                grew = true;
            }
        }
        for (const { entries, copies } of unsure.values()) {
            const each = Math.max(1, Math.floor(entries.length / copies.length));
            const staying = copies.filter(p => !leaving.has(p)).length;
            let spare = entries.filter(e => !leaving.has(e)).length - staying * each;
            // Grants are stored in the order their copies were taken: the removed copy's ones first
            const byCopy = [...entries].sort((a, b) => Number(leaving.has(copies[Math.floor(entries.indexOf(b) / each)]))
                - Number(leaving.has(copies[Math.floor(entries.indexOf(a) / each)])));
            for (const entry of byCopy) {
                if (spare <= 0) break;
                if (leaving.has(entry)) continue;
                leaving.add(entry);
                spare--;
                grew = true;
            }
        }
    }
    const taken = new Set(roots);
    return feats.filter(f => leaving.has(f) && !taken.has(f));
}

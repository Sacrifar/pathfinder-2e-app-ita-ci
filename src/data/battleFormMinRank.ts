/**
 * Leaf module (imports only the generated bundle, the catalog list and errataSystem, which imports nothing): the minimum spell rank of a battle form.
 * `types/character.ts` needs it in `migrateCharacter`; importing `data/battleForms.ts` from there closed an import
 * cycle (battleForms -> formulaEvaluator -> ... -> types/character -> battleForms). Same source as `getBattleForms()`:
 * `BattleFormDef.rank` is the effect item's `system.level.value` (1 when missing).
 */
import { getGameData } from './gameDataStore';
import library from './battle-form-library.json';
import { fixKnownBattleForm } from './errataSystem';

interface RawForm {
    _id?: string;
    name?: string;
    system?: { level?: { value?: number }; rules?: Array<{ key?: string } | null> };
}

let cache: Map<string, number> | undefined;

function buildIndex(): Map<string, number> {
    const bundle = getGameData('getBattleFormMinRank').battleForms ?? {};
    const out = new Map<string, number>();
    for (const { path } of library as Array<{ path: string }>) {
        const source = bundle[`./pf2e/${path}`]?.default as RawForm | undefined;
        if (!source?._id) continue;
        // Same corrections as getBattleForms() (the rank of the Kaiju form)
        const raw = fixKnownBattleForm({ ...source, name: source.name ?? '', system: source.system ?? {} });
        // Same filter as getBattleForms(): an effect without a BattleForm rule is not a form
        if (!(raw.system?.rules ?? []).some(r => r?.key === 'BattleForm')) continue;
        out.set(source._id, raw.system?.level?.value ?? 1);
    }
    return out;
}

/** Minimum rank of the battle form with this Foundry `_id`, or undefined if the id is not in the catalog */
export function getBattleFormMinRank(id: string): number | undefined {
    cache ??= buildIndex();
    return cache.get(id);
}

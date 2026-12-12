/**
 * Raccolta dei testi italiani delle creature divisi in lotti (docs/report/lotti-testi-creature.md): le DESCRIZIONI e i testi di capacità che
 * nessun file ha ancora. La usano `scripts/extract-creature-lot.mjs` e `creatureTextLots.test.ts`; NON è importata dall'app.
 *
 * Prima di chiamarla vanno caricate le traduzioni di contenuto e `await loadSummonTexts()` (le regole di resa e le tabelle devono essere
 * caricate, come per i test delle chiavi orfane). Scandisce tutte le ~6.100 creature (circa 45 s).
 */
import { getCreatureIndex, loadCreature } from '../data/creatureIndex';
import { foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';
import { creatureDescriptionIt } from './creatureDescriptions';
import { creatureTextFiles } from './creatureTextSources';
import {
    CREATURE_TEXT_LOT_FILE_RE, compareCreatureTextOrder, countWords, creatureTextLotOfPack, creatureTextSublotOf,
    type CreatureTextLotRef, type CreatureTextSublotLetter,
} from './creatureTextLots';
import { abilityNameIt, actionTextFamilyIt } from './summonLocalization';
import { normalizeSummonText, summonTextIt } from './summonTexts';

export interface LotDescription extends CreatureTextLotRef {
    /** Titolo della pubblicazione, come nell'indice. */
    source: string;
    /** Testo inglese come esce dal convertitore (chiave di ricerca dopo la normalizzazione). */
    en: string;
    lot: number;
    sub: CreatureTextSublotLetter;
    words: number;
    chars: number;
    /** Quante creature hanno questa descrizione. */
    creatures: number;
    /** Già in italiano (un file di `creatures-descriptions/` ha la resa). */
    translated: boolean;
}

export interface LotText {
    /** Nome inglese della capacità. */
    name: string;
    /** Il nome della capacità ha già una resa italiana. */
    nameIt: boolean;
    /** Testo inglese normalizzato. */
    en: string;
    /** Prime 6 creature che lo usano. */
    creatureNames: string[];
    /** Creatura di riferimento (la prima nell'ordine di lavoro): ne dà lotto e sotto-lotto. */
    id: string;
    level: number;
    pack: string;
    lot: number;
    sub: CreatureTextSublotLetter;
    words: number;
    chars: number;
    translated: boolean;
}

export interface CreatureTextLotCollection {
    creatureCount: number;
    /** Tutte le descrizioni distinte, in ordine di lavoro (lotto, pack, livello, nome). */
    descriptions: LotDescription[];
    /** I testi di capacità fuori dalle regole: quelli ancora senza italiano e quelli già nei file `n…` dei lotti, in ordine di lavoro. */
    texts: LotText[];
    /** Pack presenti nei dati ma non nella tabella dei lotti (devono essere 0). */
    unknownPacks: string[];
}

export async function collectCreatureTextLots(): Promise<CreatureTextLotCollection> {
    const index = [...(await getCreatureIndex())].sort(compareCreatureTextOrder);
    const unknownPacks = new Set<string>();
    const lotFileKeys = new Set<string>();
    for (const file of creatureTextFiles()) {
        if (!CREATURE_TEXT_LOT_FILE_RE.test(file.path.split('/').pop() ?? '')) continue;
        for (const entry of file.batch.entries) lotFileKeys.add(normalizeSummonText(entry.en));
    }
    const descriptions = new Map<string, LotDescription>();
    const texts = new Map<string, LotText>();
    let creatureCount = 0;
    for (const entry of index) {
        const lot = creatureTextLotOfPack(entry.pack);
        const sub = creatureTextSublotOf(entry);
        if (lot === undefined || sub === undefined) { unknownPacks.add(entry.pack); continue; }
        const creature = await loadCreature(entry.id);
        if (!creature) continue;
        creatureCount++;
        const monster = foundryCreatureToGMMonster(creature, { id: `db:${entry.id}` });
        const description = monster.description?.trim() ?? '';
        if (description) {
            const key = normalizeSummonText(description);
            const known = descriptions.get(key);
            if (known) known.creatures++;
            else {
                descriptions.set(key, {
                    id: entry.id, name: entry.name, level: entry.level, pack: entry.pack, source: entry.source, en: description,
                    lot, sub, words: countWords(description), chars: description.length, creatures: 1,
                    translated: creatureDescriptionIt(description) !== undefined,
                });
            }
        }
        for (const action of monster.actions) {
            const en = normalizeSummonText(action.text ?? '');
            if (!en || actionTextFamilyIt({ name: action.name, text: en }) !== undefined) continue;
            const translated = summonTextIt(en) !== undefined;
            if (translated && !lotFileKeys.has(en)) continue;
            const known = texts.get(en);
            if (known) {
                if (known.creatureNames.length < 6 && !known.creatureNames.includes(entry.name)) known.creatureNames.push(entry.name);
                continue;
            }
            texts.set(en, {
                name: action.name, nameIt: abilityNameIt(action.name) !== action.name, en, creatureNames: [entry.name], id: entry.id,
                level: entry.level, pack: entry.pack, lot, sub, words: countWords(en), chars: en.length, translated,
            });
        }
    }
    return {
        creatureCount,
        descriptions: [...descriptions.values()],
        texts: [...texts.values()],
        unknownPacks: [...unknownPacks].sort(),
    };
}

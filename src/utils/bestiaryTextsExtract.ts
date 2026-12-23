/**
 * Raccolta dei nomi e dei testi di capacita' dell'intero bestiario (tutte le creature dei pack Foundry), con la frequenza.
 * Lo usano `scripts/extract-bestiary-texts.mjs`, `scripts/count-bestiary-abilities.mjs` e il test delle chiavi orfane;
 * NON e' importato dall'app. Le funzioni a regola (`actionTextFamilyIt`) restano fuori: i testi che coprono non vanno nei lotti.
 */
import { getCreatureIndex, loadCreature } from '../data/creatureIndex';
import { foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';
import { actionTextFamilyIt } from './summonLocalization';
import { normalizeSummonText } from './summonTexts';

export interface BestiaryTextStat {
    /** Nome inglese della (prima) capacita' con questo testo. */
    name: string;
    /** Quante azioni del bestiario hanno questo testo. */
    count: number;
    /** Alcune creature in cui compare (contesto per chi traduce). */
    creatures: Set<string>;
    /** Testo inglese normalizzato. */
    en: string;
}

export interface BestiaryCollection {
    creatureCount: number;
    /** Testo normalizzato -> statistiche (esclusi quelli coperti dalle famiglie a regola). */
    texts: Map<string, BestiaryTextStat>;
    /** Nome inglese di capacita' -> numero di azioni con quel nome. */
    names: Map<string, number>;
    /** Tutti i testi normalizzati del bestiario, anche quelli ora coperti da una regola (una voce di lotto resa a regola non e' orfana). */
    allKeys: Set<string>;
}

export async function collectBestiaryTexts(): Promise<BestiaryCollection> {
    const index = await getCreatureIndex();
    const texts = new Map<string, BestiaryTextStat>();
    const names = new Map<string, number>();
    const allKeys = new Set<string>();
    let creatureCount = 0;
    for (const entry of index) {
        const creature = await loadCreature(entry.id);
        if (!creature) continue;
        creatureCount++;
        const monster = foundryCreatureToGMMonster(creature, { id: `db:${entry.id}` });
        for (const action of monster.actions) {
            names.set(action.name, (names.get(action.name) ?? 0) + 1);
            const en = normalizeSummonText(action.text ?? '');
            if (en) allKeys.add(en);
            if (!en || actionTextFamilyIt({ name: action.name, text: en }) !== undefined) continue;
            const known = texts.get(en) ?? { name: action.name, count: 0, creatures: new Set<string>(), en };
            known.count++;
            if (known.creatures.size < 6) known.creatures.add(entry.name);
            texts.set(en, known);
        }
    }
    return { creatureCount, texts, names, allKeys };
}

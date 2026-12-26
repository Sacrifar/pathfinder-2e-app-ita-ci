/**
 * Perimetro dei testi da tradurre degli animali evocabili (Summon Animal, rango 10) e loro raccolta dai dati.
 * Lo usano lo script `scripts/extract-summon-texts.mjs` e il test delle chiavi orfane; NON e' importato dall'app.
 */
import { getCreatureIndex, loadCreature } from '../data/creatureIndex';
import { foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';
import { actionTextFamilyIt } from './summonLocalization';
import { filterSummonCandidates } from './summonRules';
import { normalizeSummonText } from './summonTexts';

export interface FoundSummonText {
    /** Nome inglese della (prima) capacita' con questo testo. */
    name: string;
    creatures: Set<string>;
    /** Testo inglese normalizzato. */
    en: string;
}

/** Testi distinti (normalizzati) delle azioni degli animali evocabili che le famiglie a regola non coprono, con nome e creature. */
export async function collectSummonTexts(): Promise<{ creatureCount: number; found: Map<string, FoundSummonText>; allKeys: Set<string> }> {
    const candidates = filterSummonCandidates(await getCreatureIndex(), 'summon-animal', 10);
    const found = new Map<string, FoundSummonText>();
    /** Tutti i testi, anche quelli ora coperti da una regola (una voce di lotto resa a regola non e' orfana). */
    const allKeys = new Set<string>();
    for (const entry of candidates) {
        const creature = await loadCreature(entry.id);
        if (!creature) continue;
        const monster = foundryCreatureToGMMonster(creature, { id: `db:${entry.id}` });
        for (const action of monster.actions) {
            const en = normalizeSummonText(action.text ?? '');
            if (en) allKeys.add(en);
            if (!en || actionTextFamilyIt({ name: action.name, text: en }) !== undefined) continue;
            const known = found.get(en) ?? { name: action.name, creatures: new Set<string>(), en };
            known.creatures.add(entry.name);
            found.set(en, known);
        }
    }
    return { creatureCount: candidates.length, found, allKeys };
}

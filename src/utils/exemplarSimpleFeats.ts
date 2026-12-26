/**
 * Exemplar Class Feats - elenco dei talenti dell'Esemplare posseduti.
 *
 * Il codice dei rilevatori `has<Feat>` e `getMaxIkons` duplicato e' stato tolto (non importato da nessuno: l'unico
 * consumatore e' ExemplarModal, che usa `getExemplarFeats`); il limite di ikon sta in exemplarIkons.getMaxIkons e i
 * talenti ikon in exemplarSpark (IMBUE_FEATS, con livello della voce).
 */

import type { Character } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';
import { isExemplar } from './exemplarIkons';
import { getEffectiveFeats } from './featSlotUsage';

/**
 * Talenti dell'Esemplare posseduti e attivi al livello corrente, con il nome nella lingua richiesta.
 * - Solo talenti col tratto `exemplar` (esclude generali, di abilita' e di altre classi presi dall'Esemplare);
 * - il livello conta sulla VOCE in character.feats[] (quando il talento e' stato preso), non su quello del dato: un
 *   talento preso sopra il livello attuale resta nel personaggio (invariante builder) ma non compare finche' non e' attivo;
 * - `featId` puo' essere slug o `_id` Foundry (getFeatById li risolve entrambi); scarta solo i doppioni della STESSA voce
 *   (stesso talento, stesso livello); le prese ripetute a livelli diversi (talenti ripetibili) restano.
 * Un personaggio che non e' un Esemplare (anche con la Dedizione Esemplare) non ha questo elenco.
 */
export function getExemplarFeats(character: Character, language: string = 'en'): string[] {
    if (!isExemplar(character)) return [];

    const level = character.level || 1;
    const seen = new Set<string>();
    const names: string[] = [];
    for (const entry of getEffectiveFeats(character)) {
        const feat = getFeatById(entry.featId);
        if (!feat || !feat.traits?.includes('exemplar')) continue;
        const entryLevel = entry.level ?? feat.level ?? 1;
        if (entryLevel > level) continue;
        // Doppione = la STESSA voce salvata due volte (slug e `_id`, stesso livello e slot). Le prese ripetute legittime
        // (es. Scintilla Energizzata di classe + quella concessa da Ambizione Naturale, stesso livello, slot diverso)
        // restano. Stessa chiave del Comandante (getCommanderFeats).
        const key = `${feat.id}|${entryLevel}|${entry.slotType ?? entry.source}|${entry.planChoiceId ?? ''}`;
        if (seen.has(key)) continue;
        seen.add(key);
        names.push(language === 'it' && feat.nameIt ? feat.nameIt : feat.name);
    }
    return names;
}

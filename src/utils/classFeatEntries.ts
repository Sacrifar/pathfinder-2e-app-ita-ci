import type { Character, CharacterFeat } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';
import type { LoadedFeat } from '../data/pf2e-loader';
import { getActiveFeats } from './featSlotUsage';

export interface ClassFeatEntry {
    entry: CharacterFeat;
    feat: LoadedFeat;
    /** Livello della VOCE (quando il talento è stato preso), con ripiego sul livello del talento. */
    level: number;
}

export interface ClassFeatEntryOptions {
    /** Tratto di classe che il talento deve avere (es. 'rogue'). */
    trait: string;
    /** Esclude le voci con questi slotType (es. talenti concessi in slot generale/abilità). */
    excludeSlotTypes?: ReadonlyArray<NonNullable<CharacterFeat['slotType']>>;
    /** Se true (default) tiene solo le voci con source 'class'; il Comandante le raccoglie da qualsiasi source. */
    onlyClassSource?: boolean;
}

/**
 * Voci di `character.feats` che sono talenti di una classe, per i modali (elenco + contatore).
 * Regola unica (builder: niente si cancella, scendere di livello nasconde, risalire restituisce):
 * - la voce conta solo se `entry.level ?? feat.level` <= livello del PG;
 * - il talento deve avere il tratto di classe (e quindi deve esistere nei dati);
 * - le voci inattive (`getActiveFeats`: slot archetipo con Archetipo Gratuito spento, e figli concessi solo da loro) sono escluse;
 * - doppione = la STESSA voce salvata due volte (slug e `_id`, stesso livello e slot): chiave
 *   `feat.id | livello voce | slotType ?? source | planChoiceId`. Le prese ripetute legittime
 *   (stesso talento a livelli o slot diversi) restano una riga per voce.
 */
export function getClassFeatEntries(character: Character, options: ClassFeatEntryOptions): ClassFeatEntry[] {
    const characterLevel = character.level || 1;
    const onlyClass = options.onlyClassSource ?? true;
    const seen = new Set<string>();
    const result: ClassFeatEntry[] = [];
    // Solo voci attive: con Archetipo Gratuito spento i talenti in slot 'archetype' (e i figli concessi solo da loro) non contano.
    for (const entry of getActiveFeats(character)) {
        if (onlyClass && entry.source !== 'class') continue;
        if (entry.slotType && options.excludeSlotTypes?.includes(entry.slotType)) continue;
        const feat = getFeatById(entry.featId);
        if (!feat || !feat.traits?.includes(options.trait)) continue;
        const level = entry.level ?? feat.level ?? 1;
        if (level > characterLevel) continue;
        const key = `${feat.id}|${level}|${entry.slotType ?? entry.source}|${entry.planChoiceId ?? ''}`;
        if (seen.has(key)) continue;
        seen.add(key);
        result.push({ entry, feat, level });
    }
    return result;
}

/** `featId` delle voci di getClassFeatEntries (come salvati nella scheda: i modali li risolvono per nome). */
export function getClassFeatIds(character: Character, options: ClassFeatEntryOptions): string[] {
    return getClassFeatEntries(character, options).map(e => e.entry.featId);
}

/**
 * Helper di test: talenti nello slot 'archetype' di una fixture.
 *
 * Un talento con `slotType: 'archetype'` scelto a mano e' ATTIVO solo con Archetipo Gratuito acceso (`variantRules.freeArchetype`): senza, lo slot non esiste,
 * il talento resta in `character.feats` (invariante del builder: nulla si cancella) ma il ricalcolo lo ignora (`featSlotUsage.isInactiveArchetypeFeat`,
 * `characterRecalculator.getInactiveArchetypeFeats`). Una fixture che lo aggiunge senza accendere la variante fa fallire il test o, peggio, lo fa
 * passare per il motivo sbagliato (l'effetto atteso e' assente e l'asserzione e' un «nessun effetto»). Questo helper aggiunge i talenti E accende la
 * variante insieme, e fallisce forte se un talento non esiste o non sarebbe effettivo (livello sopra quello della scheda).
 *
 * Regole che restano fuori dall'helper (dichiarate): un talento CONCESSO da un altro talento (`grantedBy`) segue il suo concedente (attivo se il
 * concedente lo e'); un talento concesso da qualcosa che non e' una voce di talento (Dedizione di un archetipo di classe) e' attivo comunque.
 * `freeArchetypeIgnoreDedicationRestriction` non decide l'attivita': non viene toccato.
 *
 * Puro: non modifica l'ingresso, non ricalcola (lo fa il chiamante, come per ogni fixture), nessuno stato di modulo (vitest gira con `isolate: false`).
 */
import { createEmptyCharacter } from '../../types';
import type { Character, CharacterFeat } from '../../types';
import { getFeats } from '../../data/pf2e-loader';
import { getEffectiveFeats } from '../featSlotUsage';

export interface ArchetypeFeatSpec {
    /** Nome inglese, slug o `_id` Foundry del talento */
    feat: string;
    /** Livello della voce (default: il livello del talento). Sopra il livello della scheda il ricalcolo lo ignora: l'helper lo rifiuta (`allowInactive`) */
    level?: number;
    /** `'raw'` (default): l'`_id` Foundry (`rawId || id`, come lo salva l'app); `'slug'`: lo slug. Alcuni test provano apposta le due forme */
    idForm?: 'raw' | 'slug';
    choices?: string[];
    choiceMap?: Record<string, string>;
    /** featId del talento che lo concede: il talento concesso segue il concedente */
    grantedBy?: string;
}

export interface WithArchetypeFeatsOptions {
    /**
     * Non rifiutare un talento che non sarebbe effettivo (livello sopra quello della scheda): per i test dell'invariante del builder («il talento resta
     * in `feats`, il ricalcolo lo ignora, tornando su si riattiva»). Un talento che non esiste e' rifiutato comunque.
     */
    allowInactive?: boolean;
}

function resolveFeat(ref: string) {
    const feats = getFeats();
    const found = feats.find(f => f.name === ref) ?? feats.find(f => f.id === ref) ?? feats.find(f => f.rawId === ref);
    if (!found) throw new Error(`withArchetypeFeats: talento «${ref}» non trovato (nome inglese, slug o _id)`);
    return found;
}

/**
 * `character` con i talenti in piu' nello slot 'archetype' e `variantRules.freeArchetype` acceso. Le varianti: prima i default, poi quelle del personaggio
 * (anche parziali o assenti: molte fixture passano un oggetto a meta'), poi `freeArchetype: true`.
 * Errore se il talento non esiste o, senza `allowInactive`, se la voce non e' tra i talenti effettivi (livello sopra quello della scheda).
 */
export function withArchetypeFeats(character: Character, feats: ReadonlyArray<string | ArchetypeFeatSpec>, options: WithArchetypeFeatsOptions = {}): Character {
    const entries: CharacterFeat[] = feats.map(spec => {
        const s: ArchetypeFeatSpec = typeof spec === 'string' ? { feat: spec } : spec;
        const feat = resolveFeat(s.feat);
        return {
            featId: s.idForm === 'slug' ? feat.id : (feat.rawId || feat.id),
            level: s.level ?? (Number(feat.level) || 1),
            source: 'class',
            slotType: 'archetype',
            ...(s.choices ? { choices: s.choices } : {}),
            ...(s.choiceMap ? { choiceMap: s.choiceMap } : {}),
            ...(s.grantedBy ? { grantedBy: s.grantedBy } : {}),
        };
    });
    const result: Character = {
        ...character,
        variantRules: { ...createEmptyCharacter().variantRules, ...character.variantRules, freeArchetype: true },
        feats: [...(character.feats ?? []), ...entries],
    };
    if (!options.allowInactive) {
        const effective = getEffectiveFeats(result);
        for (const entry of entries) {
            if (!effective.includes(entry)) {
                const name = feats.length > 0 ? resolveFeatName(entry.featId) : entry.featId;
                throw new Error(`withArchetypeFeats: «${name}» (livello ${entry.level}) non e' effettivo sulla scheda di livello ${result.level || 1}: il ricalcolo lo ignorerebbe (livello del talento sopra quello della scheda). Alza il livello della scheda o usa { allowInactive: true } per provare l'invariante del builder.`);
            }
        }
    }
    return result;
}

function resolveFeatName(featId: string): string {
    return getFeats().find(f => f.rawId === featId || f.id === featId)?.name ?? featId;
}

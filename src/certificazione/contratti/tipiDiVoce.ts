/** I tipi di voce concessa, dalla natura della fonte. Li usano i contratti K3 (apertura) e K4 (copie). */
import { getFeatById } from '../../data';
import type { LoadedFeat } from '../../data/pf2e-loader';
import type { CharacterFeat } from '../../types';
import { isClassArchetypeDedicationGrant } from '../../utils/classArchetypeDedication';
import { parseGrantedItems } from '../../utils/featChoiceParsing';
import { isSpecializationGrantTag } from '../../utils/grantTags';
import { HERITAGE_GRANT_PREFIX, resolveGrantedFeat } from '../../utils/originGrants';
import { slug } from '../strati/proprieta';

/**
 * Le regole del talento danno quella voce, da sole o con la risposta a una casella: la scrive applyGrantedFeats quando il talento si
 * prende. Una voce che i dati non danno la può scrivere solo il ricalcolo, e quindi deve tornare da sola.
 */
export const dalleRegole = (padre: LoadedFeat, voce: string) => parseGrantedItems(padre)
    .some(g => g.type === 'feat' && (g.uuid.includes('{') || resolveGrantedFeat(g.uuid)?.id === voce));

/**
 * Le voci che il ricalcolo ridà benché le diano anche i dati, per talento che concede. È un elenco dichiarato e non una prova sulla scheda:
 * con l'app già rotta la prova direbbe che non tornano, e il difetto passerebbe per il limite dichiarato di chi vive nel salvataggio.
 * tipiDiVoce.cert.test.ts lo confronta con l'app su tutti i talenti dei dati, e diventa rosso se ne manca o ne avanza una.
 */
export const RIDATE: Record<string, readonly string[]> = {
    // ensureRogueGrantedFeats (rogueGrantedFeats.ts)
    'predictive-purchase-rogue': ['prescient-consumable', 'prescient-planner'],
};

/** La voce viene da un'altra fonte, non dal giocatore. Quella propria del background non ha `grantedBy` (backgroundItemFeats.ts). */
export const concessa = (f: CharacterFeat) => !!f.grantedBy || f.source === 'heritage' || f.source === 'bonus';

/** I soli tipi che nessuno ridà: la voce la scrive il gesto del giocatore, e vive nel salvataggio */
const NEL_SALVATAGGIO = ['talento', 'scelta del retaggio'];
export const siRigenera = (f: CharacterFeat) => concessa(f) && !NEL_SALVATAGGIO.includes(tipoDiVoce(f)!);

/**
 * Il tipo di una voce concessa della scheda; `undefined` per una presa dal giocatore. Lo dicono l'etichetta della voce e i dati, mai ciò che
 * l'app fa in quel momento. Il talento la cui voce torna da sola, o che i dati non danno, è un tipo a sé: se il ricalcolo smette di ridarla,
 * non deve confondersi con le altre.
 */
export function tipoDiVoce(f: CharacterFeat): string | undefined {
    // Le regole del retaggio (ensureOriginGrantedFeats) scrivono la stessa `source` del talento che il giocatore sceglie, ma si rigenerano
    if (f.grantedBy?.startsWith(HERITAGE_GRANT_PREFIX)) return 'retaggio';
    if (f.source === 'heritage') return 'scelta del retaggio';
    if (!f.grantedBy) return f.source === 'bonus' ? 'background' : undefined;
    if (isClassArchetypeDedicationGrant(f.grantedBy)) return 'archetipo di classe';
    if (isSpecializationGrantTag(f.grantedBy)) return 'sottoclasse';
    const padre = getFeatById(f.grantedBy);
    if (!padre) return f.grantedBy.split(':')[0];
    const voce = slug(f.featId);
    return !dalleRegole(padre, voce) || RIDATE[padre.id]?.includes(voce) ? 'talento ' + padre.id : 'talento';
}

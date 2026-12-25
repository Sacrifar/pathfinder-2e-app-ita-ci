/**
 * Lotti dei nomi italiani delle creature (docs/report/lotti-nomi-creature.md): sei file separati, così sei sessioni traducono in parallelo
 * senza toccare lo stesso file. FOGLIA come `creatureNames.ts`: solo i JSON dei lotti.
 *
 * Ogni nome base inglese appartiene a UN lotto, scelto dall'iniziale dell'ULTIMA parola (in inglese è il nome principale: «Bone Cultist»
 * e «Fire Cultist» finiscono nello stesso lotto e si traducono allo stesso modo). I Colpi stanno tutti nel lotto 1.
 */
import lot1 from '../data/i18n/creature-names/lotto-1.json';
import lot2 from '../data/i18n/creature-names/lotto-2.json';
import lot3 from '../data/i18n/creature-names/lotto-3.json';
import lot4 from '../data/i18n/creature-names/lotto-4.json';
import lot5 from '../data/i18n/creature-names/lotto-5.json';
import lot6 from '../data/i18n/creature-names/lotto-6.json';

export interface CreatureNameLotFile {
    /** Nome inglese (base, senza parentesi) -> nome italiano. */
    names: Record<string, string>;
    /** Colpo inglese -> nome italiano (solo lotto 1). */
    strikes: Record<string, string>;
    /** Nomi e Colpi lasciati in originale per scelta (nomi propri di PNG, divinità, luoghi, organizzazioni; prestiti del glossario). */
    original: { names: string[]; strikes: string[] };
}

/** I file dei lotti, in ordine: indice 0 = lotto 1. */
export const CREATURE_NAME_LOT_FILES: readonly CreatureNameLotFile[] = [lot1, lot2, lot3, lot4, lot5, lot6] as unknown as CreatureNameLotFile[];

/** Lotto (1-6) per iniziale dell'ultima parola: s = 1; a-c = 2; d-g = 3; h-m = 4; n-r = 5; t-z = 6; senza lettere = 1. */
export function creatureNameLot(base: string): number {
    const words = base.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().match(/[a-z]+/g);
    const initial = words ? words[words.length - 1][0] : '';
    if (!initial || initial === 's') return 1;
    if (initial <= 'c') return 2;
    if (initial <= 'g') return 3;
    if (initial <= 'm') return 4;
    if (initial <= 'r') return 5;
    return 6;
}

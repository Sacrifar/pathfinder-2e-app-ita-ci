/**
 * La fonte scritta accanto a un incantesimo innato (pagina Innati e stampa): serve quando lo stesso incantesimo ha più righe
 * (due talenti, usi distinti) o quando la riga divide un uso con altre («X o Y, scegli a ogni lancio»).
 */
import { getBackgroundById, getFeatById, getHeritageById } from '../data/pf2e-loader';
import { getItTranslation } from '../data/translations';
import type { InnateSpell } from '../types/character';
import { getEsotericaSourceLabel } from './investigatorMethodology';
import { backgroundDataId } from './backgroundBoostRule';

export function getInnateSourceName(row: Pick<InnateSpell, 'source' | 'sourceKey' | 'sourceType'>, language: 'en' | 'it'): string {
    const kind = row.sourceType === 'heritage' || row.sourceType === 'background' ? row.sourceType : 'feat';
    const lookup = kind === 'heritage' ? getHeritageById : kind === 'background' ? getBackgroundById : getFeatById;
    const name = row.sourceKey ? lookup(kind === 'background' ? backgroundDataId(row.sourceKey) : row.sourceKey)?.name : undefined;
    if (!name) return getEsotericaSourceLabel(row.source, language);
    return (language === 'it' && getItTranslation(kind, name).nameIt) || name;
}

type LabelledRow = Pick<InnateSpell, 'usesGroup' | 'itemGrantKey'> & { spell: { id: string } };

/** La riga deve dire da dove viene: un'altra riga ha lo stesso incantesimo, o l'uso è in comune. Gli oggetti la scrivono già. */
export const needsInnateSourceName = (row: LabelledRow, rows: readonly LabelledRow[]): boolean =>
    !row.itemGrantKey && (!!row.usesGroup || rows.some(other => other !== row && !other.itemGrantKey && other.spell.id === row.spell.id));

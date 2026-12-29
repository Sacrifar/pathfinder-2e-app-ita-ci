import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { getIkonById } from './exemplarIkons';
import { IKON_BUFF_SOURCE, WARPED_BY_RAGE_BUFF_NAME, WARPED_BY_RAGE_BUFF_NAME_IT } from './exemplarImmanence';

/**
 * Nome mostrato di un bonus attivo: i buff dei privilegi di classe hanno `source = classFeature:<Nome>`
 * e `name = <Nome>` in inglese; in italiano si mostra il nome localizzato del privilegio.
 * I buff dell'immanenza di un ikon dell'Esemplare (`source = exemplar-ikon-immanence`, id `<source>:<ikonId>:<chiave>`,
 * nome `<Ikon> (immanence)`) mostrano in italiano «<Ikon> (immanenza)».
 */
export function getBuffDisplayName(buff: { name: string; nameIt?: string; source?: string; id?: string }, language: 'en' | 'it'): string {
    if (language === 'it' && buff.nameIt) return buff.nameIt;
    if (language === 'it' && buff.source === IKON_BUFF_SOURCE && buff.id) {
        const ikonId = buff.id.slice(IKON_BUFF_SOURCE.length + 1).split(':')[0];
        if (ikonId === 'warped-by-rage' && buff.name === WARPED_BY_RAGE_BUFF_NAME) return WARPED_BY_RAGE_BUFF_NAME_IT;
        const ikon = getIkonById(ikonId);
        if (ikon?.nameIt && buff.name === `${ikon.name} (immanence)`) return `${ikon.nameIt} (immanenza)`;
        return buff.name;
    }
    if (language !== 'it' || !buff.source?.startsWith('classFeature:')) return buff.name;
    const featureName = buff.source.slice('classFeature:'.length);
    return buff.name === featureName ? getClassFeatureNameIt(featureName) ?? buff.name : buff.name;
}

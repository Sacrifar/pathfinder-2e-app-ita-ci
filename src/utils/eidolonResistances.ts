/** Resistances of the eidolon («fire 4», «all-phased 3»), as shown on its card */
import { getDamageType, OTHER_DAMAGE_TYPE_IT } from '../data/damageTypes';

/** Entries that are not a damage type: the i18n key of their label */
const LABEL_KEYS: Record<string, string> = {
    'all': 'eidolon.resistance.all',
    'all-phased': 'eidolon.resistance.allPhased',
    'critical hits': 'eidolon.resistance.criticalHits',
    'precision': 'eidolon.resistance.precision',
};

export function formatEidolonResistance(resistance: string, t: (key: string) => string, language: string = 'en'): string {
    const match = /^(.*) (\d+)$/.exec(resistance);
    if (!match) return resistance;
    const [, type, value] = match;
    const damage = language === 'it' ? getDamageType(type)?.it ?? OTHER_DAMAGE_TYPE_IT[type] ?? type : type;
    return `${LABEL_KEYS[type] ? t(LABEL_KEYS[type]) : damage} ${value}`;
}

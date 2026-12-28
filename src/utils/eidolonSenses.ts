import { formatDistance } from './formatDistance';

/** Localizza i sensi dei template eidolon ('darkvision', 'motion sense (precise) 60 ft', ...) con le chiavi `senses.*` */
export function formatEidolonSense(sense: string, t: (key: string) => string, language: string = 'en'): string {
    const m = sense.trim().match(/^([a-z -]+?)(?:\s*\((precise|imprecise|vague)\))?(?:\s+(\d+)\s*(?:ft|feet))?$/i);
    if (!m) return sense;
    const slug = m[1].trim().toLowerCase().replace(/\s+/g, '-');
    const key = `senses.${slug}`;
    const label = t(key);
    if (!label || label === key) return sense;
    const precision = m[2] ? ` (${t(`senses.${m[2].toLowerCase()}`)})` : '';
    const range = m[3] ? ` ${formatDistance(Number(m[3]), language)}` : '';
    return `${label}${precision}${range}`;
}

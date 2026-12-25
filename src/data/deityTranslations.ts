/**
 * Italian text of the deity detail (unofficial, see docs/GLOSSARIO-IT.md).
 * Block files in ./i18n/deities/, one per index range of DEITY_DATA; see docs/report-fix/divinita-0.md.
 * Untranslated deities/fields fall back to the English text.
 */

import { getContentNameIt } from './translations';
import b0 from './i18n/deities/000-079.it.json';
import b1 from './i18n/deities/080-159.it.json';
import b2 from './i18n/deities/160-239.it.json';
import b3 from './i18n/deities/240-319.it.json';
import b4 from './i18n/deities/320-399.it.json';
import b5 from './i18n/deities/400-480.it.json';

export type DeityTextField = 'title' | 'areasOfConcern' | 'edicts' | 'anathema' | 'symbol' | 'sacredAnimal' | 'sacredColors';
export type DeityTextIt = Partial<Record<DeityTextField, string>>;

/** Block files in DEITY_DATA index order. The last block holds every deity from index 400 on. */
export const DEITY_BLOCKS: Array<{ file: string; from: number; to: number; data: Record<string, DeityTextIt> }> = [
    { file: '000-079', from: 0, to: 79, data: b0 as Record<string, DeityTextIt> },
    { file: '080-159', from: 80, to: 159, data: b1 as Record<string, DeityTextIt> },
    { file: '160-239', from: 160, to: 239, data: b2 as Record<string, DeityTextIt> },
    { file: '240-319', from: 240, to: 319, data: b3 as Record<string, DeityTextIt> },
    { file: '320-399', from: 320, to: 399, data: b4 as Record<string, DeityTextIt> },
    { file: '400-480', from: 400, to: Infinity, data: b5 as Record<string, DeityTextIt> },
];

const DEITY_TEXT_IT: Record<string, DeityTextIt> = Object.assign({}, ...DEITY_BLOCKS.map(b => b.data));

/** Italian names of the Foundry folders (`group`). */
export const DEITY_GROUP_IT: Record<string, string> = {
    'Other Gods': 'Altre Divinità',
    'Core Gods': 'Divinità Principali',
    'Demon Lords': 'Signori dei Demoni',
    'Archdevils': 'Arcidiavoli',
    'Azlanti Pantheon': 'Pantheon Azlanti',
    'Mwangi Gods': 'Divinità Mwangi',
    'Giant Gods': 'Divinità dei Giganti',
    'Hero-Gods': 'Eroi-Divinità',
    'In Memoriam': 'In Memoriam',
    'Sarkorian Gods': 'Divinità Sarkoriane',
    'Green Man Faiths': "Fedi dell'Uomo Verde",
    'Sahkil Tormentors': 'Tormentatori Sahkil',
    'Empyreal Lords': 'Signori Empirei',
    'Dwarven Gods': 'Divinità Naniche',
    'Daemon Harbingers': 'Araldi dei Dàimon',
    'Qlippoth Lords': 'Signori dei Qlippoth',
    'Ancient Osirian Gods': 'Antiche Divinità Osiriane',
    'Apocalypse Riders': "Cavalieri dell'Apocalisse",
    'Queens of the Night': 'Regine della Notte',
    'Vudrani Gods': 'Divinità Vudrane',
    'Philosophies': 'Filosofie',
    'Elemental Lords': 'Signori Elementali',
    'Monitor Demigods': 'Semidei Osservatori',
    'Outer Gods and Great Old Ones': 'Divinità Esterne e Grandi Antichi',
    'Tian Gods': 'Divinità Tian',
    'Infernal Dukes': 'Duchi Infernali',
    'Covenants': 'Patti',
    'Dragon Gods': 'Divinità Draconiche',
    'Pantheons': 'Pantheon',
    'Coatl Tribunal': 'Tribunale dei Coatl',
    'Goblin Gods': 'Divinità dei Goblin',
    'Eldest': 'Anziani',
    'The Forsaken': 'I Reietti',
    'Elven Gods': 'Divinità Elfiche',
    'Orc Gods': 'Divinità degli Orchi',
};

/**
 * Localized deity text field: Italian when language is 'it' and a translation exists, otherwise the English original.
 */
export function getDeityText(
    deity: { id: string } & Partial<Record<DeityTextField, string>>,
    field: DeityTextField,
    language: string,
): string | undefined {
    if (language === 'it') {
        const it = DEITY_TEXT_IT[deity.id]?.[field];
        if (it) return it;
    }
    return deity[field];
}

/** Localized group (Foundry folder) name, English fallback. */
export function getDeityGroupLabel(group: string, language: string): string {
    return (language === 'it' && DEITY_GROUP_IT[group]) || group;
}

/** Localized name of a cleric spell listed by a deity (Italian name when known, English original otherwise). */
export function getDeitySpellName(name: string, language: string): string {
    return (language === 'it' && getContentNameIt('spell', name)) || name;
}

/** Localized name of a favored weapon / divine skill reference. */
export function getDeityRefName(ref: { name: string; nameIt?: string }, language: string): string {
    return (language === 'it' && ref.nameIt) || ref.name;
}

/** UI key of the divine font label (`heal` / `harm` / `both`), or undefined for no font. */
export function getDeityFontKey(font: string): 'deity.fontHeal' | 'deity.fontHarm' | 'deity.fontBoth' | undefined {
    const f = font.toLowerCase();
    if (f === 'heal') return 'deity.fontHeal';
    if (f === 'harm') return 'deity.fontHarm';
    if (f === 'both') return 'deity.fontBoth';
    return undefined;
}

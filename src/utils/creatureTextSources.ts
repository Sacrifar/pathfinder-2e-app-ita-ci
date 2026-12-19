/**
 * I file SORGENTE (con `en`) delle traduzioni delle creature, letti per cartella: lo usano i test e le guardie, mai l'app
 * (l'app carica i file compressi da `creatureTextLoaders.ts`). Un file nuovo in una delle cartelle entra da solo.
 * `creatures-*-texts/*.it.json` = testi delle capacità; `creatures-descriptions/*.it.json` = descrizioni.
 */
import type { SummonTextBatch } from './summonTexts';

export interface CreatureTextFile {
    /** Percorso del file come lo dà il glob (`../data/i18n/creatures-mc-texts/t01.it.json`). */
    path: string;
    batch: SummonTextBatch;
}

const abilityLots = import.meta.glob('../data/i18n/creatures-*-texts/*.it.json', { eager: true, import: 'default' }) as Record<string, SummonTextBatch>;
const descriptionLots = import.meta.glob('../data/i18n/creatures-descriptions/*.it.json', { eager: true, import: 'default' }) as Record<string, DescriptionBatch>;

/** Un file di descrizioni: voci `{ id (slug della creatura), name, en, it }`. */
export interface DescriptionBatch {
    lotto: number;
    entries: Array<{ id: string; name: string; en: string; it: string }>;
}
export interface CreatureDescriptionFile {
    path: string;
    batch: DescriptionBatch;
}

const toFiles = <T,>(lots: Record<string, T>): Array<{ path: string; batch: T }> => Object.keys(lots).sort().map(path => ({ path, batch: lots[path] }));

/** Lotti dei testi delle capacità: tutti, oppure solo gli evocati (`summon`), o solo una cartella (`bestiary`, `mc`, `extra`, …). */
export function creatureTextFiles(folder: 'all' | string = 'all'): CreatureTextFile[] {
    return toFiles<SummonTextBatch>(abilityLots).filter(file => folder === 'all' || file.path.includes(`/creatures-${folder}-texts/`));
}

/** Lotti delle descrizioni (`creatures-descriptions/dNN.it.json`). */
export function creatureDescriptionFiles(): CreatureDescriptionFile[] {
    return toFiles(descriptionLots);
}

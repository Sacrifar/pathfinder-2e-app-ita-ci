// Dati delle pagine 2 e 3 della scheda stampabile (/sheet/:id/print). Nessuna logica propria: i livelli vengono da
// printLevels (getFeatsByLevel), l'inventario da printInventory (getInventoryGroups), le azioni da printActions
// (getPrintActions); qui si raccolgono solo i campi della biografia, la divinita' e le note (testo semplice).
import type { Character } from '../types';
import { getDeityById } from '../data/deities';
import { getDeityText } from '../data/deityTranslations';
import { getFeatsByLevel } from './printLevels';
import type { PrintLevelRow } from './printLevels';
import { getInventoryGroups } from './printInventory';
import type { InventoryPrintData } from './printInventory';
import { getPrintActions } from './printActions';
import type { PrintActionRow } from './printActions';
import { localizedName } from './printSheet';
import type { PrintLanguage } from './printSheet';

export interface PrintPage2 {
    name: string;
    levels: PrintLevelRow[];
    inventory: InventoryPrintData;
}

export interface PrintBiography {
    ethnicity: string;
    nationality: string;
    birthplace: string;
    age: string;
    /** «Genere e pronomi»: i due campi uniti */
    genderPronouns: string;
    height: string;
    weight: string;
    appearance: string;
    attitude: string;
    beliefs: string;
    likes: string;
    dislikes: string;
    catchphrases: string;
    allies: string;
    enemies: string;
    organizations: string;
}

export interface PrintDeity {
    name: string;
    /** Testo della divinita' nella lingua della scheda (inglese se manca la traduzione) */
    edicts: string;
    anathema: string;
}

export interface PrintPage3 {
    name: string;
    /** Solo un'immagine incorporata (data URL): un indirizzo esterno potrebbe non caricarsi in stampa, il riquadro resta vuoto */
    avatar?: string;
    biography: PrintBiography;
    deity: PrintDeity | null;
    /** Note di campagna in testo semplice (le note della scheda sono HTML dell'editor) */
    notes: string;
    actions: PrintActionRow[];
}

const ENTITIES: Record<string, string> = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&#x27;': "'", '&apos;': "'" };

/** HTML dell'editor delle note -> testo semplice con a capo (paragrafi, elenchi puntati con «•»). */
export function htmlToPlainText(html: string): string {
    if (!html) return '';
    return html
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<li[^>]*>/gi, '\n• ')
        .replace(/<\/(p|div|h[1-6]|ul|ol|li|blockquote)>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&(?:nbsp|amp|lt|gt|quot|apos|#39|#x27);/g, e => ENTITIES[e] ?? e)
        .replace(/[ \t]+\n/g, '\n')
        // un a capo solo tra le righe (chiusura di un paragrafo + apertura di un elemento dell'elenco ne darebbero due)
        .replace(/\n{2,}/g, '\n')
        .trim();
}

export function buildPrintPage2(character: Character, language: PrintLanguage): PrintPage2 {
    return {
        name: character.name,
        levels: getFeatsByLevel(character, language),
        inventory: getInventoryGroups(character, language),
    };
}

export function buildPrintPage3(character: Character, language: PrintLanguage): PrintPage3 {
    const bio = character.biography || {};
    const clean = (v: string | undefined) => (v || '').trim();
    const deity = character.deityId ? getDeityById(character.deityId) : undefined;
    const avatar = bio.avatarUrl && /^data:image\//i.test(bio.avatarUrl.trim()) ? bio.avatarUrl.trim() : undefined;
    return {
        name: character.name,
        ...(avatar ? { avatar } : {}),
        biography: {
            ethnicity: clean(bio.ethnicity),
            nationality: clean(bio.nationality),
            birthplace: clean(bio.birthplace),
            age: clean(bio.age),
            genderPronouns: [clean(bio.gender), clean(bio.pronouns)].filter(Boolean).join(' · '),
            height: clean(bio.height),
            weight: clean(bio.weight),
            appearance: clean(bio.appearance),
            attitude: clean(bio.attitude),
            beliefs: clean(bio.beliefs),
            likes: clean(bio.likes),
            dislikes: clean(bio.dislikes),
            catchphrases: clean(bio.catchphrases),
            allies: clean(bio.allies),
            enemies: clean(bio.enemies),
            organizations: clean(bio.organizations),
        },
        // editti e anatema: la traduzione italiana esiste per molte divinita' (stessa fonte del browser delle divinita'), inglese altrimenti
        deity: deity ? {
            name: localizedName(deity, language),
            edicts: clean(getDeityText(deity, 'edicts', language)),
            anathema: clean(getDeityText(deity, 'anathema', language)),
        } : null,
        notes: htmlToPlainText(character.notes || ''),
        actions: getPrintActions(character, language),
    };
}

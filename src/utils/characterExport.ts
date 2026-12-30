/**
 * Export & Sharing Utilities for Pathfinder 2e Characters
 */

import { Character, migrateCharacter } from '../types';
import { generateId } from './uuid';
import { archiveGuard } from './archiveSession';
import { getStorageSaveError, upsertCharacter, type SaveResult } from './characterStorage';
import { buildShareLink } from './shareLink';
import { absorbBundledCustomDefinitions, findMissingCustomReferences, readBundledCharacter, withUsedCustomDefinitions } from './customPack';

export { withUsedCustomDefinitions, absorbBundledCustomDefinitions, findMissingCustomReferences };

const MAX_FILENAME_NAME_LENGTH = 40;
// Letters with no NFD decomposition that would otherwise vanish (Æsir → aesir, not sir)
const NON_DECOMPOSABLE: Record<string, string> = { 'æ': 'ae', 'œ': 'oe', 'ø': 'o', 'ß': 'ss', 'ł': 'l', 'đ': 'd', 'ð': 'd', 'þ': 'th' };

/**
 * File name of a character export: always `pf2e-<name>-<id8>.json`.
 * `<name>` = lowercase, accents removed, anything outside [a-z0-9] → `-` (runs collapsed, ends trimmed, max 40 chars),
 * `character` when nothing is left; `<id8>` = first 8 alphanumeric characters of the id (keeps two same-name characters apart).
 */
export function buildCharacterExportFilename(character: Pick<Character, 'name' | 'id'>): string {
    const slug = (character.name || '')
        .toLowerCase()
        .replace(/[æœøßłđðþ]/g, ch => NON_DECOMPOSABLE[ch] ?? ch)
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, MAX_FILENAME_NAME_LENGTH)
        .replace(/-+$/g, '');
    const id8 = (character.id || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 8) || 'noid';
    return `pf2e-${slug || 'character'}-${id8}.json`;
}

/**
 * Export character as JSON file
 */
export function exportCharacterAsJSON(character: Character): void {
    const dataStr = JSON.stringify(withUsedCustomDefinitions({ ...character, pendingSale: undefined, receivedSessionGiftIds: undefined }), null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = buildCharacterExportFilename(character);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    // Revoking right after click can cancel the download in some browsers
    setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Minimal shape check so arbitrary JSON (arrays, unrelated objects) is rejected before any overwrite prompt. */
export function isCharacterLike(value: unknown): boolean {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const v = value as Record<string, unknown>;
    return !!v.abilityScores && typeof v.abilityScores === 'object' && typeof v.level === 'number';
}

/**
 * Import character from JSON file
 * Applies ID migration to handle old character formats
 */
export async function importCharacterFromJSON(file: File): Promise<Character> {
    const current = archiveGuard();
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            if (!current()) { reject(new Error('Account changed')); return; }
            try {
                const parsed: unknown = JSON.parse(e.target?.result as string);
                if (!isCharacterLike(parsed)) {
                    reject(new Error('Not a valid character file'));
                    return;
                }
                const character = readBundledCharacter(parsed as object);
                // Apply migration using the migrateCharacter utility
                const migratedCharacter = migrateCharacter({ ...character, pendingSale: undefined, receivedSessionGiftIds: undefined });
                resolve(migratedCharacter);
            } catch {
                reject(new Error('Invalid JSON file'));
            }
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsText(file);
    });
}

/** An imported character always becomes a NEW character (fresh id), never overwrites an existing one. */
export function prepareImportedCharacter(imported: Character): Character {
    const now = new Date().toISOString();
    return { ...imported, pendingSale: undefined, receivedSessionGiftIds: undefined, id: generateId(), createdAt: imported.createdAt || now, updatedAt: now } as Character;
}

/**
 * Copy stat block to clipboard (the text: statBlock.ts, loaded only here)
 */
export async function copyStatBlockToClipboard(character: Character): Promise<void> {
    const { generateStatBlock } = await import('./statBlock');
    const statBlock = generateStatBlock(character);
    try {
        await navigator.clipboard.writeText(statBlock);
        return Promise.resolve();
    } catch {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = statBlock;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            document.execCommand('copy');
            textArea.remove();
            return Promise.resolve();
        } catch {
            textArea.remove();
            return Promise.reject(new Error('Failed to copy'));
        }
    }
}

/**
 * Generate the shareable link of a character (compressed, in the URL fragment: see shareLink.ts).
 * Returns '' when the link cannot be built.
 */
export async function generateShareableLink(character: Character): Promise<string> {
    try {
        return (await buildShareLink(character)).url;
    } catch (error) {
        console.error('Failed to generate share link:', error);
        return '';
    }
}

export { buildShareLink, parseCharacterFromLink } from './shareLink';

/**
 * Trigger print dialog for character sheet
 */
export function printCharacterSheet(): void {
    window.print();
}

/**
 * Save character to localStorage
 */
export function saveCharacterToStorage(character: Character): SaveResult {
    upsertCharacter(character, { immediate: true });
    // upsertCharacter returns the character, not the write outcome: the immediate write already ran (and published its failure),
    // so read it back without flushing again (a second flush would retry the whole list and log the failure twice)
    const failure = getStorageSaveError();
    return failure ? { ok: false, ...failure } : { ok: true };
}

/**
 * Full "import a file" pipeline shared by the sheet's menu and the character list: parse + migrate the file, give it a
 * fresh id (never overwrites an existing character), save it, and report the custom content it references but lacks.
 * Rejects when the file is not a valid character file. `saved` is the outcome of the local write: when it failed
 * (storage full or blocked) the character lives only in memory and is lost on reload, so callers must not report success.
 */
export async function importCharacterFileAsNew(file: File): Promise<{ character: Character; missingCustom: string[]; saved: SaveResult }> {
    const current = archiveGuard();
    const imported = await importCharacterFromJSON(file);
    if (!current()) throw new Error('Account changed');
    const character = prepareImportedCharacter(imported);
    const saved = saveCharacterToStorage(character);
    return { character, missingCustom: findMissingCustomReferences(character), saved };
}

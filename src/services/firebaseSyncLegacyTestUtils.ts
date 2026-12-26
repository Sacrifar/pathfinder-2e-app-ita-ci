// Test fixture: the original reader and writer from 832287b03:src/services/firebaseSync.ts
// (before the Firestore array fix). Only imports and unused account lifecycle code omitted.
import type { User } from 'firebase/auth';
import { collection, doc, setDoc, getDocs, getDocsFromServer, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';
import type { Character } from '../types';
import { archiveAccepts, archiveGuard } from '../utils/archiveSession';
import { getCharacter, removePendingSave } from '../utils/characterStorage';
import { absorbBundledCustomDefinitions, withUsedCustomDefinitions } from '../utils/customPack';
import { CloudSyncCancelledError } from './firebaseSync';

const accountEpoch = 0;

/** Clean an object so it has no `undefined` values before saving to Firestore */
function sanitizeForFirestore<T>(data: T): T {
    return JSON.parse(JSON.stringify(data)) as T;
}

/**
 * Save a single character to Cloud Firestore
 * Stored at: users/{userId}/characters/{characterId}
 */
export async function saveCharacterToCloud(character: Character, user?: User | null): Promise<void> {
    const current = archiveGuard();
    const epoch = accountEpoch;
    const activeUser = user || auth.currentUser;
    if (!activeUser) {
        throw new Error('User not authenticated');
    }

    if (!archiveAccepts(activeUser.uid)) throw new CloudSyncCancelledError();
    const sanitized = sanitizeForFirestore({
        ...withUsedCustomDefinitions(character),
        _cloudUpdatedAt: new Date().toISOString(),
    });

    const charDocRef = doc(db, 'users', activeUser.uid, 'characters', character.id);
    // Full replacement (no merge): a merge keeps map keys the sheet has since removed (e.g. a skill increase
    // or a boost level), which another device would then download as if still chosen. Replacing also
    // drops a tombstone (deleted/deletedAt), so saving over one restores the character.
    await setDoc(charDocRef, {
        ...sanitized,
        updatedAtServer: serverTimestamp(),
    });
    if (current() && epoch === accountEpoch && getCharacter(character.id)?.updatedAt === character.updatedAt) removePendingSave(character.id);
}

export interface CloudCharacters {
    /** Live characters */
    alive: Character[];
    /** Tombstones: character id -> deletion time (ms since epoch) */
    deletedIds: Map<string, number>;
}

/**
 * Load all characters for the authenticated user from Cloud Firestore.
 * Tombstone documents ({ deleted: true }) are separated from live characters.
 */
export async function loadCharactersFromCloud(
    user?: User | null,
    options: { fromServer?: boolean } = {},
): Promise<CloudCharacters> {
    const activeUser = user || auth.currentUser;
    if (!activeUser) {
        return { alive: [], deletedIds: new Map() };
    }

    const charsCollRef = collection(db, 'users', activeUser.uid, 'characters');
    const current = archiveGuard();
    const epoch = accountEpoch;
    // fromServer: bypass the persistent cache, so an unreachable backend throws instead of returning stale data
    const snapshot = options.fromServer ? await getDocsFromServer(charsCollRef) : await getDocs(charsCollRef);
    if (!current() || epoch !== accountEpoch) throw new CloudSyncCancelledError();

    const alive: Character[] = [];
    const deletedIds = new Map<string, number>();
    snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.deleted === true) {
            const deletedMs = new Date(data.deletedAt || data.updatedAt || 0).getTime();
            deletedIds.set(data.id || docSnap.id, Number.isNaN(deletedMs) ? 0 : deletedMs);
            return;
        }
        // Remove internal Firestore server fields if any before returning Character
        const { updatedAtServer: _, _cloudUpdatedAt: __, deleted: ___, deletedAt: ____, ...charData } = data;
        alive.push(absorbBundledCustomDefinitions(charData) as Character);
    });

    return { alive, deletedIds };
}

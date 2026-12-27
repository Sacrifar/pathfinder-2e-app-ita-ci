import { describe, expect, it } from 'vitest';
import { isValidCloudId, MAX_CLOUD_ID_LENGTH } from './gmEncounterLibraryId';

describe('isValidCloudId', () => {
    it('accetta id normali (uuid, slug)', () => {
        expect(isValidCloudId('0b9d8c9e-1f40-4a43-8d39-1d2c1d3a9f10')).toBe(true);
        expect(isValidCloudId('goblin-warrior')).toBe(true);
        expect(isValidCloudId('a'.repeat(MAX_CLOUD_ID_LENGTH))).toBe(true);
    });

    it('rifiuta cio\' che rompe un id di documento Firestore', () => {
        expect(isValidCloudId('a/b')).toBe(false);
        expect(isValidCloudId('')).toBe(false);
        expect(isValidCloudId('   ')).toBe(false);
        expect(isValidCloudId('.')).toBe(false);
        expect(isValidCloudId('..')).toBe(false);
        expect(isValidCloudId('__nome__')).toBe(false);
        expect(isValidCloudId('a'.repeat(MAX_CLOUD_ID_LENGTH + 1))).toBe(false);
        expect(isValidCloudId(5)).toBe(false);
        expect(isValidCloudId(undefined)).toBe(false);
    });
});

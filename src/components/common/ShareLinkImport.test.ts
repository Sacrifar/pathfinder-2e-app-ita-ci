import { describe, it, expect, vi } from 'vitest';
import type { Character } from '../../types';
import { applyShareImport } from './ShareLinkImport';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';

const ch = { id: 'a', name: 'Aria' } as unknown as Character;
const upsert = () => vi.fn((c: Character) => c);

describe('importazione da link con errore di salvataggio', () => {
    it('new con errore attivo: salvato in memoria, si apre la scheda con navigazione interna', () => {
        const up = upsert();
        const out = applyShareImport(ch, 'new', { copyName: 'x', upsert: up as never, hasError: () => true });
        expect(up).toHaveBeenCalledTimes(1);
        expect(out).toEqual({ kind: 'saved', id: 'a', reload: false, adoptInOpenSheet: false });
    });

    it('copy con errore attivo: id nuovo, navigazione interna', () => {
        const up = upsert();
        const out = applyShareImport(ch, 'copy', { copyName: 'Aria (copia)', upsert: up as never, hasError: () => true, newId: () => 'n1' });
        expect(out).toEqual({ kind: 'saved', id: 'n1', reload: false, adoptInOpenSheet: false });
        expect(up.mock.calls[0][0]).toMatchObject({ id: 'n1', name: 'Aria (copia)' });
    });

    it('replace con errore attivo: upsertCharacter NON chiamato, sostituzione bloccata', () => {
        const up = upsert();
        const out = applyShareImport(ch, 'replace', { copyName: 'x', upsert: up as never, hasError: () => true });
        expect(up).not.toHaveBeenCalled();
        expect(out).toEqual({ kind: 'replace-blocked' });
    });

    it('replace senza errore: salva e chiede il reload della scheda', () => {
        const up = upsert();
        const out = applyShareImport(ch, 'replace', { copyName: 'x', upsert: up as never, hasError: () => false });
        expect(up).toHaveBeenCalledTimes(1);
        expect(out).toEqual({ kind: 'saved', id: 'a', reload: true, adoptInOpenSheet: false });
    });

    it('replace: la scrittura stessa e\' la prima a fallire (errore assente prima, attivo dopo upsert): niente reload, la scheda aperta adotta la copia', () => {
        const up = upsert();
        const hasError = vi.fn().mockReturnValueOnce(false).mockReturnValue(true);
        const out = applyShareImport(ch, 'replace', { copyName: 'x', upsert: up as never, hasError });
        expect(up).toHaveBeenCalledTimes(1);
        expect(out).toEqual({ kind: 'saved', id: 'a', reload: false, adoptInOpenSheet: true });
    });

    it('eccezione dell\'archivio: failed', () => {
        const out = applyShareImport(ch, 'new', { copyName: 'x', upsert: (() => { throw new Error('x'); }) as never, hasError: () => false });
        expect(out).toEqual({ kind: 'failed' });
    });

    it('il messaggio di sostituzione bloccata esiste in en e it', () => {
        expect(en['share.import.error.replaceBlocked']).toBeTruthy();
        expect(italian['share.import.error.replaceBlocked']).toBeTruthy();
    });
});

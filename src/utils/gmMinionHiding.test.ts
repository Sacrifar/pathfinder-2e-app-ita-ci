import { describe, expect, it, vi } from 'vitest';
import { gmMinionHiding } from './gmMinionHiding';

describe('quando c’è il comando «Nascondi»', () => {
    const run = vi.fn();

    it('solo al GM di una sessione col GM: senza GM le regole non ammettono il campo', () => {
        expect(gmMinionHiding(true, 'ABCD1234', { gmless: true }, run)).toBeUndefined();
        expect(gmMinionHiding(false, 'ABCD1234', {}, run)).toBeUndefined();
        expect(gmMinionHiding(true, 'ABCD1234', {}, run)?.keys).toEqual([]);
    });

    it('un campo rovinato nel documento non rompe l’elenco', () => {
        expect(gmMinionHiding(true, 'ABCD1234', { hiddenMinions: 'u1' as unknown as string[] }, run)?.keys).toEqual([]);
    });
});

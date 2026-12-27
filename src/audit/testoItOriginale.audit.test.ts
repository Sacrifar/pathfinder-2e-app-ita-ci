/**
 * Creature L0b: il marcatore «resta in originale» (`creatures-original.json`) è letto dall'audit dei testi italiani: un nome di creatura lasciato
 * com'è per scelta non è segnalato come inglese da tradurre (regola `inglese`), mentre lo stesso nome non marcato sì. Il file vero ha gli elenchi
 * vuoti (si riempiono dopo l'approvazione dell'utente): qui l'elenco è finto, `costruisciLessico` lo legge come legge quello vero.
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('../utils/creatureOriginal', async importOriginal => ({
    ...(await importOriginal<typeof import('../utils/creatureOriginal')>()),
    allLeftOriginal: () => ['Two Tusk'],
}));

const { costruisciLessico, scanText } = await import('./testoItLib');

describe('testoIt: «resta in originale»', () => {
    const lessico = costruisciLessico();

    it('un nome marcato non è segnalato come inglese; uno non marcato sì (controllo)', () => {
        expect(lessico.senzaResa.has('Two Tusk')).toBe(true);
        expect(scanText('Two Tusk', lessico).map(r => r.regola)).not.toContain('inglese');
        expect(scanText('Fading Fox', lessico).map(r => r.regola)).toContain('inglese');
    });
});

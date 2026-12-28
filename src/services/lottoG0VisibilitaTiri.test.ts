/**
 * Lotto G0 · B6: in una sessione senza GM chi tiene il tavolo non è il GM (`gm(code)` è falso per tutti), quindi non può scrivere in `gmRolls`
 * (firestore.rules: solo `gm(code)`). Il tiro «solo GM» del danno persistente di un mostro (PersistentDamageReminder) restava in coda e riprovava per sempre.
 * Ora un mittente che non è il GM manda sempre il tiro in `rolls` (pubblico): non c'è nessun GM a cui nasconderlo.
 */
import { describe, expect, it } from 'vitest';
import { resolveRollVisibility, sessionRollForSender, sessionRollPayload } from './gmSessionLogic';
import type { DiceRoll } from '../types/dice';

const roll: DiceRoll = { id: 'pers', formula: '1d6', label: 'Goblin: danno persistente', total: 4, modifier: 0, rolls: [], isCritSuccess: false, isCritFailure: false, timestamp: 1 };
const identity = { uid: 'u1', rollerName: 'Giocatore', characterName: 'Avventuriero', perception: 5 };

describe('lotto G0 · B6: visibilità dei tiri di sessione', () => {
    it('sessione senza GM: il tiro «solo GM» del tavolo parte come pubblico', () => {
        expect(resolveRollVisibility({ isGm: false, requested: 'gm' })).toBe('public');
        expect(resolveRollVisibility({ isGm: false, requested: 'gm', override: 'gm' })).toBe('public');
        expect(resolveRollVisibility({ isGm: false })).toBe('public');
    });
    it('il GM mantiene la sua scelta: segreto per default, pubblico se lo chiede', () => {
        expect(resolveRollVisibility({ isGm: true })).toBe('gm');
        expect(resolveRollVisibility({ isGm: true, requested: 'public' })).toBe('public');
        expect(resolveRollVisibility({ isGm: true, requested: 'gm', override: 'public' })).toBe('public');
    });
    it('un tiro «gm» già in coda di un mittente che non è il GM esce come pubblico (la coda bloccata si libera)', () => {
        const stuck = sessionRollPayload(roll, { ...identity, visibility: 'gm' });
        expect(sessionRollForSender(stuck, false).visibility).toBe('public');
        expect(sessionRollForSender(stuck, true).visibility).toBe('gm');
        const ok = sessionRollPayload(roll, { ...identity, visibility: 'public' });
        expect(sessionRollForSender(ok, false)).toBe(ok);
    });
});

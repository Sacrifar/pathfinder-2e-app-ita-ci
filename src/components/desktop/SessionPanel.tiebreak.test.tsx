import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountFake, type FakeRoot } from '../../hooks/fakeReactRoot';
import { SessionPanel } from './SessionPanel';
import type { InitiativeEntry } from '../../services/gmSession';

/* QA con login (fg), anomalia 6: il badge «Vince i pareggi» deve vedersi anche nel tracker d'iniziativa del GM (è lui che gestisce l'ordine),
 * non solo nell'elenco del giocatore (SheetInitiativePanel / MobileInitiativePanel). I figli pesanti sono finti: conta solo il testo della riga. */
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => key, language: 'en' }) }));
vi.mock('../common/Icon', () => ({ Icon: () => null }));
vi.mock('./InitiativeMoveButtons', () => ({ InitiativeMoveButtons: () => null }));
vi.mock('./StealthDetectionInfo', () => ({ StealthDetectionInfo: () => null }));
vi.mock('./CombatantStatsEditor', () => ({ CombatantStatsEditor: () => null }));
vi.mock('./CombatantHealthBadge', () => ({ CombatantHealthBadge: () => null }));
vi.mock('./CombatantConditions', () => ({ CombatantConditions: () => null }));
vi.mock('./PersistentDamageReminder', () => ({ PersistentDamageReminder: () => null }));

let root: FakeRoot | undefined;
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined }); });
afterEach(() => { root?.unmount(); root = undefined; vi.unstubAllGlobals(); });

const entry = (id: string, name: string, extra: Partial<InitiativeEntry> = {}): InitiativeEntry => ({ id, name, total: 15, isMonster: false, dex: 2, order: 0, ...extra });

function show(entries: InitiativeEntry[], gm: boolean): string {
    root = mountFake();
    root.render(createElement(SessionPanel, {
        entries, currentTurn: entries[0].id, round: 1, gm,
        onTurn: vi.fn(), rolls: [], secretRollIds: [], onMonsterRoll: vi.fn(), manualOrder: false, onMove: vi.fn(), onResetOrder: vi.fn(),
    }));
    return root.text();
}

describe('SessionPanel: badge «Vince i pareggi» nel tracker del GM', () => {
    it('il GM vede il badge accanto a chi ha la priorità nei pareggi, e solo accanto a lui', () => {
        const text = show([entry('a', 'Senza Gettone', { total: 20 }), entry('b', 'Con Gettone', { tiebreakFirst: true })], true);
        expect(text.match(/gm\.sessionTiebreakFirst/g)).toHaveLength(1);
        // il badge viene dopo il nome di chi lo merita (la riga è l'ultima: niente altro nome dopo di lui)
        expect(text.indexOf('gm.sessionTiebreakFirst')).toBeGreaterThan(text.indexOf('Con Gettone'));
        expect(text.indexOf('gm.sessionTiebreakFirst')).toBeGreaterThan(text.indexOf('Senza Gettone'));
    });

    it('nessun badge se nessuno ha la priorità', () => {
        expect(show([entry('a', 'Uno'), entry('b', 'Due')], true)).not.toContain('gm.sessionTiebreakFirst');
    });

    it('vale anche per il tracker senza GM (tutti al tavolo)', () => {
        expect(show([entry('a', 'Con Gettone', { tiebreakFirst: true })], false)).toContain('gm.sessionTiebreakFirst');
    });
});

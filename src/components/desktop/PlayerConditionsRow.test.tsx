import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { InitiativeEntry } from '../../services/gmSessionLogic';
import type { PlayerConditions } from '../../services/gmCombatantConditions';
import { LanguageProvider } from '../../hooks/useLanguage';
import { SessionPanel as RealSessionPanel } from './SessionPanel';

// Stessa ricetta di CombatantConditions.test.tsx: moduli veri, niente vi.mock/vi.resetModules() (M2, memoria)
type Panel = React.FC<{
    entries: InitiativeEntry[]; currentTurn: string; gm: boolean; onTurn: () => void; rolls: never[]; secretRollIds: string[];
    onMonsterRoll: () => void; manualOrder: boolean; onMove: () => void; onResetOrder: () => void;
    playerConditions?: PlayerConditions; onPlayerConditions?: () => void;
}>;
const SessionPanel = RealSessionPanel as unknown as Panel;
afterEach(() => vi.unstubAllGlobals());

const hero = (extra: Partial<InitiativeEntry> = {}): InitiativeEntry => ({ id: 'u1', name: 'Valeros', total: 15, isMonster: false, dex: 2, order: 1, ...extra });
const goblin = (): InitiativeEntry => ({ id: 'g1', name: 'Goblin', total: 10, isMonster: true, dex: 2, order: 2 });
const render = (gm: boolean, playerConditions: PlayerConditions | undefined, withHandler: boolean) => {
    vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined });
    return renderToStaticMarkup(
        <LanguageProvider>
            <SessionPanel entries={[hero(), goblin()]} currentTurn="" gm={gm} onTurn={() => undefined} rolls={[]} secretRollIds={[]} onMonsterRoll={() => undefined}
                manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined}
                playerConditions={playerConditions} onPlayerConditions={withHandler ? () => undefined : undefined} />
        </LanguageProvider>,
    );
};

describe('condizioni informative sulla riga di un PG (F6 L17-10)', () => {
    it('il GM vede i chip del PG con Rimuovi e il pulsante per aggiungerne', () => {
        const html = render(true, { u1: [{ id: 'frightened', value: 2 }] }, true);
        expect(html).toContain('Spaventato 2');
        expect(html).toContain('Rimuovi condizione: Spaventato 2 (Valeros)');
        expect(html).toContain('aria-label="Aggiungi condizione: Valeros"');
    });
    it('un giocatore vede i chip ma nessun pulsante di modifica', () => {
        const html = render(false, { u1: [{ id: 'frightened', value: 2 }] }, false);
        expect(html).toContain('Spaventato 2');
        expect(html).not.toContain('gm-condition-remove');
        expect(html).not.toContain('gm-condition-add');
        // anche con un gestore passato per errore, senza gm=true non compare nulla di modificabile
        const sneaky = render(false, { u1: [{ id: 'frightened', value: 2 }] }, true);
        expect(sneaky).not.toContain('gm-condition-remove');
        expect(sneaky).not.toContain('gm-condition-add');
    });
    it('senza condizioni il giocatore non vede nulla; il GM vede solo il pulsante; senza gestore (gmless) niente', () => {
        expect(render(false, {}, false)).not.toContain('gm-conditions-row');
        expect(render(true, undefined, false)).not.toContain('gm-conditions-row');
        expect(render(true, {}, true)).toContain('gm-condition-add');
    });
    it('Afferrato e Trattenuto portano il promemoria «fino alla fine del prossimo turno», le altre condizioni no', () => {
        const grabbed = render(false, { u1: [{ id: 'grabbed' }] }, false);
        expect(grabbed).toContain('Afferrato');
        const reminder = 'fino alla fine del prossimo turno di chi l&#x27;ha causata';
        expect(grabbed).toContain(reminder);
        // al giocatore non si dice «rimuovila a mano»: la toglie il GM; il GM invece lo legge
        expect(grabbed).toContain('La rimuove il GM');
        expect(grabbed).not.toContain('Rimuovila a mano');
        const gmView = render(true, { u1: [{ id: 'grabbed' }] }, true);
        expect(gmView).toContain('Rimuovila a mano');
        expect(gmView).not.toContain('La rimuove il GM');
        expect(render(false, { u1: [{ id: 'restrained' }] }, false)).toContain(reminder);
        expect(render(false, { u1: [{ id: 'prone' }] }, false)).not.toContain(reminder);
    });
    it('le condizioni di un PG non finiscono sulla riga del mostro', () => {
        const html = render(false, { u1: [{ id: 'prone' }] }, false);
        expect(html.match(/gm-condition-chip"/g)).toHaveLength(1);
    });
});

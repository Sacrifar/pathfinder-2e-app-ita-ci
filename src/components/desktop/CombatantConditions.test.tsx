import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { InitiativeEntry } from '../../services/gmSessionLogic';
import { LanguageProvider } from '../../hooks/useLanguage';
import { SessionPanel as RealSessionPanel } from './SessionPanel';

// Real modules, no vi.mock/vi.resetModules(): the roll labels (initiativeSkill/rollLabel) are not rendered by this test, and with isolate:false a
// reset would load another copy of the whole dataset into the worker (M2, memory). Language from a stubbed localStorage.
type Panel = React.FC<{
    entries: InitiativeEntry[]; currentTurn: string; gm: boolean; onTurn: () => void; rolls: never[]; secretRollIds: string[];
    onMonsterRoll: () => void; manualOrder: boolean; onMove: () => void; onResetOrder: () => void; onConditions?: () => void;
}>;
const SessionPanel = RealSessionPanel as unknown as Panel;
const context = { language: 'it' as 'en' | 'it' };
afterEach(() => { context.language = 'it'; vi.unstubAllGlobals(); });

const goblin = (extra: Partial<InitiativeEntry> = {}): InitiativeEntry => ({ id: 'g2', name: 'Goblin 2', total: 12, isMonster: true, dex: 2, order: 1, ...extra });
const render = (entries: InitiativeEntry[], gm: boolean, withHandler = true) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(
        <LanguageProvider>
            <SessionPanel entries={entries} currentTurn="" gm={gm} onTurn={() => undefined} rolls={[]} secretRollIds={[]} onMonsterRoll={() => undefined}
                manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined} onConditions={withHandler ? () => undefined : undefined} />
        </LanguageProvider>,
    );
};

describe('condizioni sulla riga del tracker (F6 L4)', () => {
    it('il GM vede «Spaventato 2», il pulsante di rimozione e quello per aggiungere', () => {
        const html = render([goblin({ conditions: [{ id: 'frightened', value: 2 }] })], true);
        expect(html).toContain('Spaventato 2');
        expect(html).toContain('gm-condition-remove');
        expect(html).toContain('Rimuovi condizione: Spaventato 2');
        expect(html).toContain('gm-condition-add');
    });
    it('il giocatore vede la condizione ma senza pulsanti per cambiarla', () => {
        const html = render([goblin({ conditions: [{ id: 'frightened', value: 2 }] })], false);
        expect(html).toContain('Spaventato 2');
        expect(html).not.toContain('gm-condition-remove');
        expect(html).not.toContain('gm-condition-add');
    });
    it('senza condizioni il giocatore non vede nulla, il GM vede solo il pulsante', () => {
        expect(render([goblin()], false)).not.toContain('gm-conditions-row');
        const html = render([goblin()], true);
        expect(html).toContain('gm-condition-add');
        expect(html).not.toContain('gm-condition-chips');
    });
    it('B476: Danni persistenti mostra formula e tipo, uno per tipo, e il GM li rimuove uno alla volta', () => {
        const html = render([goblin({ conditions: [
            { id: 'persistent-damage', formula: '1d6', damageType: 'fire' },
            { id: 'persistent-damage', formula: '1d4', damageType: 'bleed' },
        ] })], true);
        expect(html).toContain('Danni Persistenti 1d6 fuoco');
        expect(html).toContain('Danni Persistenti 1d4 sanguinamento');
        expect(html).toContain('Rimuovi condizione: Danni Persistenti 1d6 fuoco');
    });
    it('una condizione senza valore non mostra numeri', () => {
        const html = render([goblin({ conditions: [{ id: 'prone' }] })], false);
        expect(html).toContain('>Prono<');
    });
    it('Prono dice a testo che implica Impreparato, senza aggiungerlo', () => {
        const html = render([goblin({ conditions: [{ id: 'prone' }] })], true);
        expect(html).toContain('Implica anche: Impreparato.');
        expect(html).toContain('Non aggiunta in automatico.');
        expect(html.match(/gm-condition-chip"/g)).toHaveLength(1);
        // il giocatore legge l'implicazione, ma non la frase che riguarda il GM
        const player = render([goblin({ conditions: [{ id: 'prone' }] })], false);
        expect(player).toContain('Implica anche: Impreparato.');
        expect(player).not.toContain('Non aggiunta in automatico.');
    });
    it('Sovraccarico dice che implica Maldestro 1 (con il valore)', () => {
        const html = render([goblin({ conditions: [{ id: 'encumbered' }] })], false);
        expect(html).toContain('Implica anche: Maldestro 1.');
    });
    it('se la condizione implicita c\'è già non la ripete', () => {
        const html = render([goblin({ conditions: [{ id: 'prone' }, { id: 'off-guard' }] })], false);
        expect(html).not.toContain('Implica anche');
    });
    it('in inglese i nomi sono in inglese', () => {
        context.language = 'en';
        const html = render([goblin({ conditions: [{ id: 'frightened', value: 3 }] })], true);
        expect(html).toContain('Frightened 3');
        expect(html).toContain('Remove condition');
    });
    it('un documento con voci non valide non rompe la riga', () => {
        const entry = goblin({ conditions: [{ id: 7 }, null, { id: 'frightened', value: 'x' }, { id: 'prone' }] as never });
        const html = render([entry], false);
        expect(html).toContain('Prono');
        expect(html).not.toContain('Spaventato');
    });
    it('i giocatori (non mostri) non hanno la riga delle condizioni', () => {
        expect(render([goblin({ isMonster: false, conditions: [{ id: 'prone' }] })], true)).not.toContain('gm-conditions-row');
    });
});

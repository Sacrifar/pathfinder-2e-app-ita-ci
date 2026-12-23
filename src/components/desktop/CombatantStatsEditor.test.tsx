import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as initiativeSkillModule from '../../utils/initiativeSkill';
import * as rollLabelModule from '../../utils/rollLabel';
import type { InitiativeEntry } from '../../services/gmSessionLogic';

// The panel only needs these two for roll labels, which this test does not render: stubbed to keep the data graph out of the test.
// Spie sugli export invece di vi.mock + vi.resetModules(): con isolate:false il reset ricarica un'altra copia di tutto il dataset nel
// worker (M5, memoria); le spie agiscono anche se il pannello e' gia' in cache e si tolgono in afterAll.
// Same isolation recipe as ActiveConditions.test.tsx: own module graph, language from a stubbed localStorage.
type Panel = React.FC<{
    entries: InitiativeEntry[]; currentTurn: string; gm: boolean; onTurn: () => void; rolls: never[]; secretRollIds: string[];
    onMonsterRoll: () => void; manualOrder: boolean; onMove: () => void; onResetOrder: () => void; onStats?: () => void;
    onHealthHidden?: () => void; statsLocalOnly?: boolean;
}>;
let SessionPanel: Panel;
let LanguageProvider: React.FC<{ children: React.ReactNode }>;
const context = { language: 'it' as 'en' | 'it' };
/** F6 L15: contenuto della preferenza «colonne del tracker» nella memoria finta (null = nessuna scelta salvata) */
let storedColumns: string | null = null;
beforeAll(async () => {
    vi.spyOn(initiativeSkillModule, 'getInitiativeSkillName').mockImplementation(((id: string) => id) as never);
    vi.spyOn(rollLabelModule, 'localizedRollLabel').mockImplementation(((roll: { label: string }) => roll.label) as never);
    ({ SessionPanel } = await import('./SessionPanel') as unknown as { SessionPanel: Panel });
    ({ LanguageProvider } = await import('../../hooks/useLanguage'));
}, 90_000);
afterEach(() => { context.language = 'it'; storedColumns = null; vi.unstubAllGlobals(); });
// The next files of the worker must not inherit the stubs above.
afterAll(() => { vi.restoreAllMocks(); });

const goblin = (extra: Partial<InitiativeEntry> = {}): InitiativeEntry => ({ id: 'g2', name: 'Goblin 2', total: 12, isMonster: true, dex: 2, order: 1, ...extra });
const renderPanel = (entries: InitiativeEntry[], gm: boolean, extra: { onStats?: () => void; onHealthHidden?: () => void; statsLocalOnly?: boolean } = {}) => {
    vi.stubGlobal('localStorage', { getItem: (key: string) => key === 'pf2e-gm-tracker-columns' ? storedColumns : context.language, setItem: () => undefined });
    return renderToStaticMarkup(
        <LanguageProvider>
            <SessionPanel entries={entries} currentTurn="" gm={gm} onTurn={() => undefined} rolls={[]} secretRollIds={[]} onMonsterRoll={() => undefined}
                manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined} {...extra} />
        </LanguageProvider>,
    );
};
const render = (entries: InitiativeEntry[], gm: boolean, withStats = true) => renderPanel(entries, gm, { onStats: withStats ? () => undefined : undefined });

describe('colonne del tracker nascoste (F6 L15)', () => {
    const entry = () => [goblin({ hp: { value: 5, max: 12, temp: 3 }, ac: 16, note: 'ha la chiave', conditions: [{ id: 'frightened', value: 1 }] })];
    it('senza scelta salvata tutto è visibile', () => {
        const html = render(entry(), true);
        expect(html).toContain('5/12');
        expect(html).toContain('value="16"');
        expect(html).toContain('value="ha la chiave"');
    });
    it('PF nascosti: spariscono PF, danno/cura, temporanei e massimi; CA e commento restano', () => {
        storedColumns = JSON.stringify({ hp: false, ac: true, conditions: true, note: true });
        const html = render(entry(), true);
        expect(html).not.toContain('5/12');
        expect(html).not.toContain('Danno / cura');
        expect(html).not.toContain('PF temporanei');
        expect(html).not.toContain('PF massimi');
        expect(html).toContain('value="16"');
        expect(html).toContain('value="ha la chiave"');
    });
    it('CA e commento nascosti: restano i PF', () => {
        storedColumns = JSON.stringify({ hp: true, ac: false, conditions: true, note: false });
        const html = render(entry(), true);
        expect(html).toContain('5/12');
        expect(html).not.toContain('value="16"');
        expect(html).not.toContain('value="ha la chiave"');
    });
    it('tutte e tre nascoste: nessuna riga di statistiche; gli interruttori restano', () => {
        storedColumns = JSON.stringify({ hp: false, ac: false, conditions: true, note: false });
        const html = render(entry(), true);
        expect(html).not.toContain('gm-stats-row');
        expect(html).toContain('gm-columns-toggles');
    });
    it('condizioni nascoste nel tracker GM, ma non per i giocatori', () => {
        storedColumns = JSON.stringify({ hp: true, ac: true, conditions: false, note: true });
        expect(render(entry(), true)).not.toContain('gm-conditions-row');
        expect(render(entry(), false)).toContain('gm-conditions-row');
    });
    it('valore salvato corrotto: tutto visibile', () => {
        storedColumns = '{rotto';
        expect(render(entry(), true)).toContain('5/12');
    });
});

describe('riga GM con PF, CA e commento (F6 L2)', () => {
    it('mostra PF correnti/massimi, PF temporanei, CA e commento', () => {
        const html = render([goblin({ hp: { value: 5, max: 12, temp: 3 }, ac: 16, note: 'ha la chiave' })], true);
        expect(html).toContain('5/12');
        expect(html).toContain('+3 temp.');
        expect(html).toContain('PF temporanei');
        expect(html).toContain('value="16"');
        expect(html).toContain('value="ha la chiave"');
        expect(html).toContain('Danno / cura');
        expect(html).not.toContain('gm-downed-badge');
    });
    it('a 0 PF la riga è marcata «A terra» con testo oltre al colore', () => {
        const html = render([goblin({ hp: { value: 0, max: 12, temp: 0 } })], true);
        expect(html).toContain('gm-combatant-downed');
        expect(html).toContain('gm-downed-badge');
        expect(html).toContain('A terra');
    });
    it('senza PF invita a impostarli', () => {
        expect(render([goblin()], true)).toContain('PF non impostati');
    });
    it('in inglese le etichette sono in inglese', () => {
        context.language = 'en';
        const html = render([goblin({ hp: { value: 0, max: 12 } })], true);
        expect(html).toContain('Damage / heal');
        expect(html).toContain('Down');
    });
    it('la vista giocatore non mostra né PF, né CA, né commento, né «a terra»', () => {
        const html = render([goblin({ hp: { value: 0, max: 12, temp: 2 }, ac: 16, note: 'segreto' })], false);
        expect(html).not.toContain('0/12');
        expect(html).not.toContain('segreto');
        expect(html).not.toContain('gm-stats-row');
        expect(html).not.toContain('gm-downed');
        expect(html).not.toContain('A terra');
    });
    it('senza il gestore (onStats) la riga non ha il pannello', () => {
        expect(render([goblin({ hp: { value: 5, max: 12 } })], true, false)).not.toContain('gm-stats-row');
    });
});

describe('salute dei mostri ai giocatori (F6 L3)', () => {
    it('la vista giocatore mostra la parola della banda, in italiano, e nessun numero di PF', () => {
        const html = render([goblin({ healthBand: 'wounded' })], false);
        expect(html).toContain('gm-health-badge gm-health-wounded');
        expect(html).toContain('Malconcio');
        expect(html).not.toContain('Ferito');
        expect(html).not.toMatch(/\d+\/\d+/);
    });
    it('le cinque bande hanno ciascuna la propria etichetta italiana e inglese', () => {
        const names = { unhurt: ['Illeso', 'Unhurt'], wounded: ['Malconcio', 'Hurt'], badly: ['Grave', 'Badly hurt'], critical: ['Quasi a terra', 'Critical'], downed: ['A terra', 'Down'] } as const;
        for (const [band, [it_, en]] of Object.entries(names)) {
            context.language = 'it';
            expect(render([goblin({ healthBand: band as never })], false)).toContain(it_);
            context.language = 'en';
            expect(render([goblin({ healthBand: band as never })], false)).toContain(en);
        }
    });
    it('senza banda, o con un valore che non è una banda, non compare nulla', () => {
        expect(render([goblin()], false)).not.toContain('gm-health-badge');
        expect(render([goblin({ healthBand: 'dying' as never })], false)).not.toContain('gm-health-badge');
    });
    it('il giocatore non vede mai l\'interruttore del GM; il GM sì, acceso di base e spento se il combattente è nascosto', () => {
        const entries = [goblin({ healthBand: 'wounded' })];
        expect(renderPanel(entries, false, { onHealthHidden: () => undefined })).not.toContain('gm-health-toggle');
        const shown = renderPanel(entries, true, { onHealthHidden: () => undefined });
        expect(shown).toContain('gm-health-toggle');
        expect(shown).toMatch(/<input type="checkbox" checked=""[^>]*\/?>\s*Salute visibile ai giocatori/);
        const hidden = renderPanel([goblin({ healthHidden: true })], true, { onHealthHidden: () => undefined });
        expect(hidden).toContain('gm-health-toggle');
        expect(hidden).not.toMatch(/<input type="checkbox" checked=""[^>]*\/?>\s*Salute visibile ai giocatori/);
    });
    it('l\'avviso «PF solo su questo dispositivo» compare una volta sola, sotto il primo mostro', () => {
        const entries = [goblin(), goblin({ id: 'g3', name: 'Goblin 3' })];
        const html = renderPanel(entries, true, { onStats: () => undefined, statsLocalOnly: true });
        expect(html.split('gm-stats-cloud-off').length - 1).toBe(1);
        expect(html).toContain('solo su questo dispositivo');
        expect(renderPanel(entries, true, { onStats: () => undefined })).not.toContain('gm-stats-cloud-off');
    });
});

describe('riga compatta, barra del turno e registro tiri (F6 L16-5)', () => {
    const roll = (i: number, visibility: 'public' | 'gm' = 'public') => ({
        id: `r${i}`, uid: 'p1', rollerName: 'Anna', characterName: 'Seelah', kind: 'roll', visibility, perception: 0, formula: '6d6+4d8+12',
        label: 'Danno', total: i, rolls: [{ count: 6, sides: 6, results: [1, 2, 3] }], modifier: 12, isCritSuccess: false, isCritFailure: false, timestamp: 1000 + i,
    });
    const renderWithRolls = (count: number, gm = true) => {
        vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
        const rolls = Array.from({ length: count }, (_, i) => roll(i, i % 5 === 0 ? 'gm' : 'public'));
        return renderToStaticMarkup(
            <LanguageProvider>
                <SessionPanel entries={[goblin()]} currentTurn="g2" gm={gm} onTurn={() => undefined} rolls={rolls as never} secretRollIds={[]} onMonsterRoll={() => undefined}
                    manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined} onStats={() => undefined} />
            </LanguageProvider>,
        );
    };
    it('50 tiri: se ne disegnano 30 (i più recenti) e «Mostra altri» dice quanti restano', () => {
        const html = renderWithRolls(50);
        expect(html.split('gm-roll-card ').length - 1).toBe(30);
        expect(html).toContain('Mostra altri (20/20)');
        // il più recente (r49) compare prima del più vecchio mostrato (r20)
        expect(html.indexOf('= 49')).toBeLessThan(html.indexOf('= 20'));
        expect(html).not.toContain('= 19<');
    });
    it('pochi tiri: nessun «Mostra altri»; il registro ha il pulsante che lo apre e lo chiude', () => {
        const html = renderWithRolls(3);
        expect(html).not.toContain('Mostra altri');
        expect(html).toContain('aria-controls="gm-rolls-body"');
        expect(html).toContain('aria-expanded="true"');
    });
    it('formule lunghe: la formula intera sta nel title, la riga è una sola classe compatta', () => {
        expect(renderWithRolls(1)).toContain('title="6d6+4d8+12 [1, 2, 3]"');
    });
    it('la riga di un mostro GM ha barra PF cliccabile, CA in linea e il chevron che apre i dettagli (chiusi di base)', () => {
        const html = render([goblin({ hp: { value: 5, max: 12 }, ac: 16 })], true);
        expect(html).toContain('class="gm-hp-bar');
        expect(html).toContain('aria-expanded="false" aria-controls="gm-row-more-g2"');
        expect(html).toContain('id="gm-row-more-g2" class="gm-combatant-more" hidden=""');
        expect(html).toContain('gm-hp-popover" hidden=""');
        expect(html).toContain('gm-hp-sign');
    });
    it('la barra del turno (round, precedente, successivo) sta prima dell\'elenco; «Svuota iniziativa» non c\'è più nel pannello', () => {
        const html = render([goblin()], true);
        expect(html.indexOf('gm-tracker-bar')).toBeLessThan(html.indexOf('gm-combatant-list'));
        expect(html).toContain('gm-next-turn-btn');
        expect(html).toContain('gm-prev-turn-btn');
        expect(html).not.toContain('Svuota');
    });
    it('il giocatore non ha né chevron né campo PF', () => {
        const html = render([goblin({ hp: { value: 5, max: 12 } })], false);
        expect(html).not.toContain('gm-row-toggle');
        expect(html).not.toContain('gm-hp-bar');
        expect(html).not.toContain('gm-next-turn-btn');
    });
});

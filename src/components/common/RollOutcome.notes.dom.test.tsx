// @vitest-environment happy-dom
/**
 * Note per esito sotto l'esito del tiro (RollOutcome): con la CA digitata si mostrano solo le note del grado calcolato; senza CA un elenco compatto con l'etichetta
 * dell'esito («Se fallisci: …»). Il tiro d20 qui e' fisso (15, totale 25): la CA sceglie il grado senza passare dal d20 naturale (1 e 20 spostano il grado).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { RollOutcome } from './RollOutcome';
import type { DiceRoll } from '../../types/dice';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const note = { outcomes: ['failure'], text: 'You Step as a free action', textIt: 'Fai un Passo come azione gratuita', source: 'Retreating Finisher', sourceIt: 'Finalizzatore in Ritirata' };
const roll = (notes?: unknown[]): DiceRoll => ({
    id: 'r1', formula: '1d20+10', label: 'Attack', total: 25, modifier: 10, isCritSuccess: false, isCritFailure: false, timestamp: 0,
    rolls: [{ sides: 20, count: 1, results: [15] }],
    degreeRoll: { rules: [], dcLabel: 'ac', ...(notes ? { notes } : {}) },
} as unknown as DiceRoll);

let container: HTMLDivElement;
let root: Root;
const mount = async (r: DiceRoll, language: 'en' | 'it' = 'en') => {
    localStorage.setItem('pf2e-language', language);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><RollOutcome roll={r} /></LanguageProvider>); });
};
const typeAc = async (value: string) => {
    const input = container.querySelector('input') as HTMLInputElement;
    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
        setter.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
};
const notesText = () => container.querySelector('.save-outcome-notes')?.textContent ?? '';

beforeEach(() => { localStorage.clear(); });
afterEach(async () => { await act(async () => { root.unmount(); }); container.remove(); localStorage.clear(); });

describe('note per esito sotto l\'esito del tiro', () => {
    it('senza CA: un elenco compatto con l\'etichetta dell\'esito («On a failure: …», con la fonte)', async () => {
        await mount(roll([note]));
        expect(notesText()).toContain('On a failure');
        expect(notesText()).toContain('You Step as a free action');
        expect(notesText()).toContain('Retreating Finisher');
    });

    it('senza CA, in italiano: «Se fallisci: Fai un Passo come azione gratuita» con la fonte italiana', async () => {
        await mount(roll([note]), 'it');
        expect(notesText()).toContain('Se fallisci');
        expect(notesText()).toContain('Fai un Passo come azione gratuita');
        expect(notesText()).toContain('Finalizzatore in Ritirata');
    });

    it('con la CA digitata: la nota del fallimento si mostra su un fallimento (totale 25 contro CA 30), senza l\'etichetta del «se»', async () => {
        await mount(roll([note]));
        await typeAc('30');
        expect(container.textContent).toMatch(/Failure/);
        expect(notesText()).toContain('You Step as a free action');
        expect(notesText()).not.toContain('On a failure');
    });

    it('con la CA digitata: nessuna nota su un fallimento critico (CA 40), su un successo (CA 25) o su un successo critico (CA 10)', async () => {
        await mount(roll([note]));
        for (const ac of ['40', '25', '10']) {
            await typeAc(ac);
            expect(notesText(), `CA ${ac}`).toBe('');
        }
    });

    it('una nota con «insteadOn» (finalizzatore che riesce) si offre come scelta: «Puoi invece: …» sul successo e sul critico, mai sul fallimento critico', async () => {
        const choice = { ...note, insteadOn: ['success', 'criticalSuccess'] };
        await mount(roll([choice]), 'it');
        expect(notesText()).toContain('Se fallisci');
        expect(notesText()).toContain('se colpisci puoi sceglierlo al suo posto');
        await typeAc('25'); // totale 25 contro CA 25: successo
        expect(notesText()).toContain('Puoi invece');
        expect(notesText()).toContain('Fai un Passo come azione gratuita');
        await typeAc('10'); // successo critico
        expect(notesText()).toContain('Puoi invece');
        await typeAc('30'); // fallimento: la nota propria, senza «invece»
        expect(notesText()).toContain('Fai un Passo come azione gratuita');
        expect(notesText()).not.toContain('Puoi invece');
        await typeAc('40'); // fallimento critico: nessuna nota
        expect(notesText()).toBe('');
    });

    it('l\'elenco delle note e\' una regione che annuncia gli aggiornamenti (aria-live polite)', async () => {
        await mount(roll([note]));
        expect(container.querySelector('.save-outcome-notes')?.getAttribute('aria-live')).toBe('polite');
    });

    it('un tiro senza note: la regione aria-live resta montata e vuota, SENZA attributo hidden (nascosta solo visivamente dal CSS :empty), con o senza CA', async () => {
        await mount(roll());
        const region = () => container.querySelector('.save-outcome-notes') as HTMLElement;
        expect(region().getAttribute('aria-live')).toBe('polite');
        expect(region().hasAttribute('hidden')).toBe(false);
        expect(region().children).toHaveLength(0);
        await typeAc('30');
        expect(region().hasAttribute('hidden')).toBe(false);
        expect(region().children).toHaveLength(0);
    });

    it('la regione aria-live e\' lo stesso elemento prima e dopo la comparsa di una nota (non viene rimontata)', async () => {
        await mount(roll([note]));
        const before = container.querySelector('.save-outcome-notes');
        await typeAc('30'); // fallimento: la nota resta
        await typeAc('40'); // fallimento critico: nessuna nota
        await typeAc('30');
        expect(container.querySelector('.save-outcome-notes')).toBe(before);
        expect((before as HTMLElement).hasAttribute('hidden')).toBe(false);
        expect(before!.children.length).toBeGreaterThan(0);
    });

    it('una nota per piu\' esiti si mostra in ognuno di essi, e le etichette dei «se» sono quelle di tutti gli esiti', async () => {
        await mount(roll([{ outcomes: ['success', 'criticalSuccess'], text: 'On a hit, X', textIt: 'Se colpisci, X', source: 'S' }]));
        expect(notesText()).toContain('On a success');
        expect(notesText()).toContain('On a critical success');
        await typeAc('25');
        expect(notesText()).toContain('On a hit, X');
        await typeAc('10');
        expect(notesText()).toContain('On a hit, X');
        await typeAc('30');
        expect(notesText()).toBe('');
    });
});

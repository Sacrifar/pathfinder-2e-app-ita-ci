// @vitest-environment happy-dom
/**
 * HPManageModal: pulsanti rapidi −10 −5 +5 +10 accanto al righello (SF2-UX S20). Applicano subito, come campo personalizzato e righello.
 * Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { HPManageModal } from './HPManageModal';

vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => en[k] ?? k }) }));
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => undefined }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const onHPChange = vi.fn();

async function open(hp: { current: number; max: number }, temporaryHP = 0): Promise<void> {
    await act(async () => {
        root.render(<HPManageModal hp={hp} temporaryHP={temporaryHP} onHPChange={onHPChange} onClose={() => {}} />);
    });
}
const quick = (label: string) => Array.from(container.querySelectorAll<HTMLButtonElement>('.hp-quick-buttons button')).find((b) => b.textContent === label);
async function click(label: string): Promise<void> {
    const button = quick(label);
    expect(button, label).toBeTruthy();
    await act(async () => { button!.click(); });
}

describe('HPManageModal: pulsanti rapidi ±5 / ±10 (S20)', () => {
    beforeEach(() => {
        onHPChange.mockReset();
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
    });

    it('ci sono quattro pulsanti −10 −5 +5 +10, in quest\'ordine, con aria-label localizzabile', async () => {
        await open({ current: 50, max: 60 });
        const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('.hp-quick-buttons button'));
        expect(buttons.map((b) => b.textContent)).toEqual(['−10', '−5', '+5', '+10']);
        expect(buttons[0].getAttribute('aria-label')).toBe('Take 10 damage');
        expect(buttons[3].getAttribute('aria-label')).toBe('Heal 10 HP');
        expect(italian['hp.quickDamage']).toContain('{n}');
        expect(italian['hp.quickHeal']).toContain('{n}');
    });

    it('«−10» con 50 PF porta a 40 (danno)', async () => {
        await open({ current: 50, max: 60 });
        await click('−10');
        expect(onHPChange).toHaveBeenCalledTimes(1);
        expect(onHPChange).toHaveBeenCalledWith({ current: 40, temporary: 0 }, 'damage');
    });

    it('«−5» con PF temporanei li consuma prima', async () => {
        await open({ current: 50, max: 60 }, 3);
        await click('−5');
        expect(onHPChange).toHaveBeenCalledWith({ current: 48, temporary: 0 }, 'damage');
    });

    it('«+5» cura ma non supera il massimo', async () => {
        await open({ current: 58, max: 60 });
        await click('+5');
        expect(onHPChange).toHaveBeenCalledWith({ current: 60, temporary: 0 }, 'healing');
    });

    it('«+10» con 50/60 porta a 60', async () => {
        await open({ current: 50, max: 60 });
        await click('+10');
        expect(onHPChange).toHaveBeenCalledWith({ current: 60, temporary: 0 }, 'healing');
    });

    describe('riepilogo e riscontro per il tocco (UX telefono-al-tavolo UX-02)', () => {
        const live = () => container.querySelector('.hp-live-summary');
        async function openLive(hp: { current: number; max: number }, temporaryHP = 0): Promise<void> {
            await act(async () => {
                root.render(<HPManageModal hp={hp} temporaryHP={temporaryHP} onHPChange={onHPChange} onClose={() => {}} showLiveSummary />);
            });
        }

        it('senza showLiveSummary (desktop) il modale non cambia', async () => {
            await open({ current: 41, max: 41 });
            expect(live()).toBeNull();
            expect(container.querySelector('.hp-quick-hint')).toBeNull();
        });

        it('mostra i PF attuali, il massimo e i temporanei, con regione di stato', async () => {
            await openLive({ current: 41, max: 41 }, 3);
            expect(live()?.getAttribute('role')).toBe('status');
            expect(live()?.querySelector('.hp-live-value')?.textContent).toBe('HP 41/41 (+3)');
            expect(container.querySelector('.hp-quick-hint')?.textContent).toBe(en['hp.quickImmediate']);
        });

        it('dopo «−5» il riepilogo si aggiorna e dice cosa è successo', async () => {
            await openLive({ current: 41, max: 41 });
            await click('−5');
            await openLive({ current: 36, max: 41 }); // il genitore salva e ridisegna
            expect(live()?.querySelector('.hp-live-value')?.textContent).toBe('HP 36/41');
            expect(live()?.querySelector('.hp-live-change')?.textContent).toBe('−5: HP 41 → 36');
        });

        it('danno assorbito dai PF temporanei: il riscontro li nomina', async () => {
            await openLive({ current: 50, max: 60 }, 3);
            await click('−5');
            await openLive({ current: 48, max: 60 }, 0);
            expect(live()?.querySelector('.hp-live-change')?.textContent).toBe('−5: HP 50 → 48 · Temporary HP 3 → 0');
        });

        it('cura a PF pieni: il tocco ha comunque un riscontro', async () => {
            await openLive({ current: 60, max: 60 });
            await click('+5');
            expect(live()?.querySelector('.hp-live-change')?.textContent).toBe(`+5: ${en['hp.liveFull']}`);
        });

        // Maledizione dell'Oracolo: il riscontro dice la cura applicata, non quella richiesta
        async function openCursed(current: number, max: number, penalty: number): Promise<void> {
            await act(async () => {
                root.render(<HPManageModal hp={{ current, max }} temporaryHP={0} onHPChange={onHPChange} onClose={() => {}} showLiveSummary magicalHealingPenalty={penalty} />);
            });
        }
        const tickMagical = async () => { await act(async () => { container.querySelector<HTMLInputElement>('.hp-magical-healing input')!.click(); }); };

        it('con la penalità di cura magica il riscontro mostra la cura effettiva', async () => {
            await openCursed(30, 60, 2);
            await tickMagical();
            await click('+5');
            await openCursed(33, 60, 2);
            expect(live()?.querySelector('.hp-live-change')?.textContent).toBe('+3: HP 30 → 33');
        });

        it('cura annullata dalla penalità a PF pieni: «+0» senza cambiamenti, non «già al massimo»', async () => {
            await openCursed(60, 60, 5);
            await tickMagical();
            await click('+5');
            expect(live()?.querySelector('.hp-live-change')?.textContent).toBe(`+0: ${en['hp.liveNoChange']}`);
        });

        it('le chiavi nuove esistono anche in italiano', () => {
            for (const key of ['hp.quickImmediate', 'hp.liveFull', 'hp.liveNoChange']) {
                expect(en[key], key).toBeTruthy();
                expect(italian[key], key).toBeTruthy();
            }
        });
    });

    it('con la penalità di cura magica attiva, «+10» cura 10 − penalità', async () => {
        await act(async () => {
            root.render(<HPManageModal hp={{ current: 20, max: 60 }} temporaryHP={0} onHPChange={onHPChange} onClose={() => {}} magicalHealingPenalty={2} />);
        });
        const checkbox = container.querySelector<HTMLInputElement>('.hp-magical-healing input')!;
        await act(async () => { checkbox.click(); });
        await click('+10');
        expect(onHPChange).toHaveBeenCalledWith({ current: 28, temporary: 0 }, 'healing');
    });
});

// @vitest-environment happy-dom
/**
 * Riposo lungo e Furia: il riposo lungo chiude la Furia con `stopRaging`, quindi chiude anche la forma di un talento con il tratto
 * rage (Animal Rage, Dragon Transformation: «finisce quando finisce la Furia») e toglie i PF temporanei rimasti della Furia
 * (Player Core 2 p. 72). Finiscono anche le altre forme di battaglia a tempo; restano quelle senza scadenza e i PF temporanei di altre fonti.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getRageBlocker, getRageTempHP, startRaging } from '../../utils/barbarianRage';
import { RestModal } from './RestModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
const onUpdate = vi.fn<(c: Character) => void>();

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    onUpdate.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const inForm = (grantedBy: string): Character => ({
    ...createEmptyCharacter(), id: 'pg-riposo-forma', level: 16,
    activeRage: { roundsRemaining: 5 },
    battleForm: { formId: 'x', rank: 6, source: 'feat', grantedBy, roundsRemaining: 4 },
}) as unknown as Character;

const longRest = async (c: Character) => {
    await act(async () => { root.render(<LanguageProvider><RestModal character={c} onClose={() => {}} onCharacterUpdate={onUpdate} initialTab="long" /></LanguageProvider>); });
    const btn = Array.from(container.querySelectorAll('button')).find(b => /Take Long Rest/i.test(b.textContent ?? '')) as HTMLButtonElement;
    await act(async () => { btn.click(); });
    return onUpdate.mock.calls[0][0];
};

describe('RestModal: il riposo lungo chiude la forma di furia', () => {
    it('Dragon Transformation: Furia e forma finiscono insieme', async () => {
        const after = await longRest(inForm('Dragon Transformation'));
        expect(after.activeRage).toBeUndefined();
        expect(after.battleForm).toBeUndefined();
    });
    // Il riposo dura 8 ore: una forma a tempo, di furia o no, è finita da un pezzo; quella senza scadenza («finché non torni») resta
    it('anche una forma a tempo che non è di furia finisce, coi suoi PF temporanei', async () => {
        const c = inForm('Rampaging Form');
        const after = await longRest({
            ...c, activeRage: undefined, hitPoints: { ...c.hitPoints, temporary: 10 },
            battleForm: { ...c.battleForm!, source: 'spell', grantedBy: undefined, tempHpGranted: 10 },
        });
        expect(after.battleForm).toBeUndefined();
        expect(after.hitPoints.temporary).toBe(0);
    });
    it('una forma senza scadenza resta com\'era', async () => {
        const c = inForm('Rampaging Form');
        const after = await longRest({ ...c, battleForm: { ...c.battleForm!, roundsRemaining: undefined } });
        expect(after.activeRage).toBeUndefined();
        expect(after.battleForm).toMatchObject({ grantedBy: 'Rampaging Form' });
    });
    it('Forma Selvatica a tempo: finisce; illimitata: resta', async () => {
        const wild = (durationRemaining: number) => ({
            ...createEmptyCharacter(), id: 'pg-riposo-selvatica', level: 16,
            druidWildShape: { isActive: true, currentFormId: 'animal', durationRemaining },
        }) as unknown as Character;
        expect((await longRest(wild(5))).druidWildShape?.isActive).toBe(false);
        onUpdate.mockClear();
        expect((await longRest(wild(-1))).druidWildShape?.isActive).toBe(true);
    });
});

describe('RestModal: il riposo lungo toglie i PF temporanei rimasti della Furia', () => {
    const raging = (tempHpLeft: number, temporary: number): Character => {
        const base = createEmptyCharacter();
        return {
            ...base, id: 'pg-riposo-furia', level: 16, hitPoints: { ...base.hitPoints, temporary },
            activeRage: { roundsRemaining: 5, damageBonus: 2, tempHP: 18, tempHpLeft, acPenalty: 0 },
        } as Character;
    };
    it('PF della Furia intaccati: vanno a 0', async () => {
        expect((await longRest(raging(12, 12))).hitPoints.temporary).toBe(0);
    });
    it('PF temporanei di un\'altra fonte: restano', async () => {
        expect((await longRest(raging(0, 7))).hitPoints.temporary).toBe(7);
    });
    // Second Wind affatica «until you rest for 10 minutes»: 8 ore di riposo li comprendono, e la Furia torna possibile
    it('Furia con Secondo Respiro lasciata accesa: dopo il riposo non si è Affaticati', async () => {
        const base = raging(12, 12);
        const after = await longRest({ ...base, activeRage: { ...base.activeRage!, secondWind: true } });
        expect(getRageBlocker(after)).toBeNull();
        expect(startRaging(after).activeRage).toBeDefined();
    });
    // Il riposo termina la Furia e azzera anche l'attesa di 1 minuto: la prossima Furia dà di nuovo i suoi PF temporanei
    it('dopo il riposo, la Furia successiva dà tutti i PF temporanei', async () => {
        const after = await longRest({ ...raging(12, 12), rageTempHpLock: { roundsRemaining: 4 } });
        expect(after.rageTempHpLock).toBeUndefined();
        expect(startRaging(after).hitPoints.temporary).toBe(getRageTempHP(after));
        expect(getRageTempHP(after)).toBeGreaterThan(0);
    });
});

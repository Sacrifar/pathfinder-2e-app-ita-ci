// @vitest-environment happy-dom
/**
 * QA ondata 3 giro 3, f1-5 FL-A2: nell'Archivio l'anteprima Élite/Debole dell'Anguilla Elettrica nominava i Colpi e le capacità
 * in inglese («Bonus di attacco: Jaws», «Testo di Stunning Shock») mentre lo statblock sopra li mostra in italiano (Fauci, Coda,
 * Scossa Stordente). La copia salvata resta in inglese (parte dall'originale).
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCreature } from '../../data/creatureIndex';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import { localizeMonsterForDisplay } from '../../utils/summonLocalization';
import { loadSummonTexts } from '../../utils/summonTexts';
import { it as itDict } from '../../i18n/it';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => (itDict as Record<string, string>)[key] ?? key, language: 'it' }),
    useLocalizedName: () => (entity: { name: string; nameIt?: string }) => entity.nameIt || entity.name,
    useLocalizedRawDescription: () => (entity: { description: string; rawDescription?: string }) => entity.rawDescription || entity.description,
}));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rolls: [] }) }));
vi.mock('../../services/gmSession', () => ({ rollSessionMonster: vi.fn() }));

import { GMMonsterStatBlock } from './GMMonsterStatBlock';

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
});

describe('Archivio GM: anteprima Élite con i nomi italiani dello statblock', () => {
    it('Anguilla Elettrica: Fauci, Coda e Scossa Stordente nell\'anteprima; la copia salvata resta inglese', async () => {
        await loadSummonTexts();
        const original = foundryCreatureToGMMonster((await loadCreature('electric-eel'))!, { id: 'db:electric-eel' });
        const shown = localizeMonsterForDisplay(original, 'it');
        const saved: Array<typeof original> = [];
        await act(async () => { root.render(<GMMonsterStatBlock monster={shown} adjustSource={original} onSaveAdjusted={m => saved.push(m)} />); });
        const elite = Array.from(container.querySelectorAll('button')).find(b => b.textContent?.trim() === itDict['gm.adjust.elite']) as HTMLButtonElement;
        await act(async () => { elite.click(); });
        const preview = container.querySelector('.gm-adjust-preview')!;
        const rows = Array.from(preview.querySelectorAll('tr')).map(tr => tr.textContent ?? '');
        expect(rows).toContain('Bonus di attacco: Fauci+6 → +8');
        expect(rows).toContain('Bonus di attacco: Coda+6 → +8');
        expect(rows.find(r => r.startsWith('Danno: Fauci'))).toBe('Danno: Fauci1d6+3 perforante → 1d6+5 perforante');
        expect(rows.find(r => r.startsWith('Danno: Coda'))).toBe('Danno: Coda1d4+1 contundente più 1d4 elettricità più Scossa Stordente → 1d4+3 contundente più 1d4 elettricità più Scossa Stordente');
        expect(rows).toContain('Testo di Scossa StordenteCD 17 → CD 19');
        expect(preview.textContent).not.toMatch(/Jaws|Tail|Stunning Shock|stunning shock/);
        const confirm = preview.querySelector('.gm-adjust-actions button.btn-primary') as HTMLButtonElement;
        await act(async () => { confirm.click(); });
        expect(saved).toHaveLength(1);
        expect(saved[0].attacks.map(a => a.name)).toEqual(original.attacks.map(a => a.name));
        expect(saved[0].attacks.map(a => a.name)).toContain('Jaws');
        expect(saved[0].actions.map(a => a.name)).toContain('Stunning Shock');
    });
});

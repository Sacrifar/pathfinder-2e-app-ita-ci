// @vitest-environment happy-dom
/**
 * B25: nell'Archivio la riga PF è tradotta solo alla resa; una copia Élite/Debole parte dal mostro ORIGINALE (`adjustSource`) e salva
 * la riga PF in inglese, mentre lo stat block a schermo la mostra in italiano.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCreature } from '../../data/creatureIndex';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import { localizeArchiveFastHealing } from '../../utils/summonLocalization';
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

describe('Archivio GM: copia Élite/Debole e Guarigione Rapida', () => {
    it('a schermo la riga PF è in italiano, la copia salvata parte dall\'originale (PF in inglese)', async () => {
        const original = foundryCreatureToGMMonster((await loadCreature('lesser-shadow-scamp'))!, { id: 'db:lesser-shadow-scamp' });
        const shown = localizeArchiveFastHealing(original, 'it');
        expect(shown.hpNote).toContain('Guarigione Rapida');
        const saved: Array<typeof original> = [];
        await act(async () => { root.render(<GMMonsterStatBlock monster={shown} adjustSource={original} onSaveAdjusted={m => saved.push(m)} />); });
        expect(container.textContent).toContain("Guarigione Rapida 2 (all'ombra)");
        const press = async (label: string) => {
            const button = Array.from(container.querySelectorAll('button')).find(b => b.textContent?.trim() === label) as HTMLButtonElement;
            await act(async () => { button.click(); });
        };
        await press(itDict['gm.adjust.weak']);
        const confirm = Array.from(container.querySelectorAll('.gm-adjust-actions button.btn-primary'))[0] as HTMLButtonElement;
        await act(async () => { confirm.click(); });
        expect(saved).toHaveLength(1);
        expect(saved[0].hpNote).toBe(original.hpNote);
        expect(saved[0].hpNote).not.toMatch(/Guarigione/);
    });
});

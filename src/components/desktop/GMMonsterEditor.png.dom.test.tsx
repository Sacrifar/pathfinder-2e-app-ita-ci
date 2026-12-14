// @vitest-environment happy-dom
/**
 * PNG: la casella dell'editor dei mostri. È una scelta del GM (mai dedotta dalla rarità): accesa scrive `isNpc: true`,
 * spenta toglie la chiave (niente `false` salvato né inviato al cloud).
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as languageModule from '../../hooks/useLanguage';
import { it as itDict } from '../../i18n/it';
import { createGMMonster, type GMMonster } from '../../data/gmMonsters';
import { cleanGMMonster } from '../../utils/gmMonsterStorage';
import { GMMonsterEditor } from './GMMonsterEditor';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeAll(() => {
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ t: (key: string) => itDict[key] ?? key, language: 'it' })) as never);
});
afterAll(() => { vi.restoreAllMocks(); });

let root: Root;
let container: HTMLDivElement;
afterEach(async () => { await act(async () => { root.unmount(); }); container.remove(); });

async function toggleNpc(monster: GMMonster): Promise<{ box: HTMLInputElement; changes: GMMonster[] }> {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    const changes: GMMonster[] = [];
    await act(async () => { root.render(<GMMonsterEditor monster={monster} onChange={m => changes.push(m)} />); });
    const label = [...container.querySelectorAll('.gm-fields > label')].find(l => l.textContent?.trim() === 'PNG (personaggio non giocante)');
    const box = label?.querySelector('input[type="checkbox"]') as HTMLInputElement;
    await act(async () => { box.click(); });
    return { box, changes };
}

describe('editor dei mostri: casella PNG', () => {
    it('spenta di partenza (anche con rarità «unico»): accenderla scrive isNpc true e il mostro resta valido per l\'archivio', async () => {
        const unique = { ...createGMMonster(), name: 'Re Goblin', rarity: 'unique' as const };
        const { box, changes } = await toggleNpc(unique);
        expect(box.checked).toBe(false);
        expect(changes).toHaveLength(1);
        expect(changes[0].isNpc).toBe(true);
        expect(cleanGMMonster(changes[0]).isNpc).toBe(true);
    });

    it('l’aiuto è una riga visibile legata alla casella (al tocco il title non si vede), e il title resta', async () => {
        const { box } = await toggleNpc({ ...createGMMonster(), name: 'Oste' });
        const hint = container.querySelector('p.gm-npc-field-hint')!;
        expect(hint.textContent).toBe(itDict['gm.npcFieldHint']);
        expect(box.getAttribute('aria-describedby')).toBe(hint.id);
        expect(box.closest('label')!.getAttribute('title')).toBe(itDict['gm.npcFieldHint']);
    });

    it('accesa: spegnerla toglie la chiave', async () => {
        const { box, changes } = await toggleNpc({ ...createGMMonster(), name: 'Oste', isNpc: true });
        expect(box.checked).toBe(true);
        expect(changes).toHaveLength(1);
        expect('isNpc' in changes[0]).toBe(false);
        expect(JSON.stringify(changes[0])).not.toContain('isNpc');
    });
});

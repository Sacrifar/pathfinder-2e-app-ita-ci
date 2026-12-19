// @vitest-environment happy-dom
/**
 * PNG di partenza (2026-12-06): copiando dall'archivio una creatura unica non ostile (elenco di creatureNpcDefaults.ts) il mostro
 * nasce con `isNpc: true`; una unica nemica, o una comune, nasce senza il campo. La copia Élite/Debole parte dallo stesso mostro.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { getCreatureIndex } from '../../data/creatureIndex';
import { NPC_DEFAULT_SLUGS } from '../../data/creatureNpcDefaults';
import type { GMMonster } from '../../data/gmMonsters';
import type { GMMonsterStatBlockProps } from './GMMonsterStatBlock';

const seen = vi.hoisted(() => ({ props: [] as unknown[] }));

vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ language: 'en', t: (k: string) => k }) }));
vi.mock('../../hooks/useCreatureTexts', () => ({ useCreatureTexts: () => undefined }));
vi.mock('../../hooks/useMediaQuery', () => ({ useMediaQuery: () => false }));
vi.mock('./GMMonsterStatBlock', () => ({ GMMonsterStatBlock: (props: unknown) => { seen.props.push(props); return null; } }));

import { GMCreatureBrowser } from './GMCreatureBrowser';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const copied: GMMonster[] = [];

const flush = async () => { await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); }); };

/** Apre l'archivio, cerca il nome esatto, seleziona la riga e preme «Copia nel bestiario». */
async function copyFromArchive(name: string): Promise<GMMonster> {
    await act(async () => { root.render(<GMCreatureBrowser onCopyToBestiary={monster => { copied.push(monster); }} />); });
    await flush();
    const search = container.querySelector('input[type="search"]') as HTMLInputElement;
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(search, name);
        search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await flush();
    const row = Array.from(container.querySelectorAll('.gm-creature-row')).find(r => r.textContent?.includes(name)) as HTMLButtonElement;
    expect(row, `riga «${name}» nell'elenco`).toBeTruthy();
    await act(async () => { row.click(); });
    // Lo shard si carica a richiesta (la prima volta può volerci più di un istante): si aspetta lo statblock pronto
    for (let attempt = 0; attempt < 100 && !container.querySelector('.gm-creatures-detail-bar button'); attempt++) await flush();
    const copy = container.querySelector('.gm-creatures-detail-bar button') as HTMLButtonElement;
    expect(copy, 'pulsante di copia').toBeTruthy();
    await act(async () => { copy.click(); });
    return copied.at(-1)!;
}

describe('GMCreatureBrowser: PNG di partenza dalle uniche non ostili', () => {
    beforeEach(() => {
        localStorage.clear(); // l'archivio salva ricerca e filtri (saveBrowserState): niente stato tra un test e l'altro
        seen.props.length = 0;
        copied.length = 0;
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
        localStorage.clear();
    });

    it('creatura dell\'elenco: la copia nel bestiario ha isNpc true, e lo statblock (Élite/Debole) parte dallo stesso mostro', async () => {
        const slug = NPC_DEFAULT_SLUGS[0];
        const entry = (await getCreatureIndex()).find(candidate => candidate.id === slug)!;
        const monster = await copyFromArchive(entry.name);
        expect(monster.isNpc).toBe(true);
        const statBlock = seen.props.at(-1) as GMMonsterStatBlockProps;
        expect(statBlock.adjustSource?.isNpc).toBe(true);
    });

    it('creatura unica nemica o comune: nessun isNpc nella copia (mai false)', async () => {
        const index = await getCreatureIndex();
        const enemy = index.find(entry => entry.rarity === 'unique' && !NPC_DEFAULT_SLUGS.includes(entry.id)
            && index.filter(other => other.name === entry.name).length === 1)!;
        const monster = await copyFromArchive(enemy.name);
        expect(monster.isNpc).toBeUndefined();
        expect('isNpc' in monster).toBe(false);
    });
});

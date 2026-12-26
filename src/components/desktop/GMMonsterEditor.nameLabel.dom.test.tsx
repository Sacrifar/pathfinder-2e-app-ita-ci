// @vitest-environment happy-dom
/** Revisione di #303: `gm.name` è anche l'etichetta del campo `name` (nome inglese) dell'editor dei mostri, composta con t(`gm.${key}`):
 *  deve restare «Nome (inglese)». Il combattente rapido usa la sua chiave `gm.quickName` («Nome»). */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as languageModule from '../../hooks/useLanguage';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import { monsterNumberFields, monsterTextFields, type GMMonster } from '../../data/gmMonsters';
import { GMMonsterEditor } from './GMMonsterEditor';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const blank = {
    id: 'm', size: 'medium', rarity: 'common', attacks: [], actions: [],
    ...Object.fromEntries(monsterTextFields.map(key => [key, ''])),
    ...Object.fromEntries(monsterNumberFields.map(key => [key, 0])),
} as unknown as GMMonster;

beforeAll(() => {
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ t: (key: string) => itDict[key] ?? key, language: 'it' })) as never);
});
afterAll(() => { vi.restoreAllMocks(); });

let root: Root;
let container: HTMLDivElement;
// Montata per ogni prova: la seconda non disegna niente e puo' partire per prima
beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => { await act(async () => { root.unmount(); }); container.remove(); });

describe('etichette dell\'editor dei mostri', () => {
    it('il campo `name` dice «Nome (inglese)», quello italiano «Nome (italiano)»', async () => {
        await act(async () => { root.render(<GMMonsterEditor monster={blank} onChange={() => undefined} />); });
        const labels = [...container.querySelectorAll('.gm-fields > label')].map(l => l.textContent?.trim());
        expect(labels[0]).toBe('Nome (inglese)');
        expect(labels[1]).toBe('Nome (italiano)');
    });
    it('il combattente rapido ha la sua chiave, in IT ed EN', () => {
        expect(itDict['gm.quickName']).toBe('Nome');
        expect(enDict['gm.quickName']).toBe('Name');
        expect(enDict['gm.name']).toBe('Name (English)');
    });
});

// @vitest-environment happy-dom
/**
 * Revisione #521 M1 e B2: il segno `nameItAuto` della copia Élite/Debole (nome italiano composto dall'app) sparisce quando il GM scrive nel
 * campo «Nome (italiano)» o «Nome (inglese)» dell'editor: da lì il nome è suo e vince, anche in sessione. Gli altri campi non toccano il segno.
 */
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as languageModule from '../../hooks/useLanguage';
import { it as itDict } from '../../i18n/it';
import { monsterNumberFields, monsterTextFields, type GMMonster } from '../../data/gmMonsters';
import { autoAdjustedName } from '../../utils/monsterAdjustments';
import { writtenMonsterName } from '../../utils/sessionNames';
import { shownMonsterName } from '../../utils/summonLocalization';
import { GMMonsterEditor } from './GMMonsterEditor';
import { cleanGMMonster, normalizeGMMonster } from '../../utils/gmMonsterStorage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const eliteCopy = {
    id: 'm', size: 'medium', rarity: 'common', attacks: [], actions: [],
    ...Object.fromEntries(monsterTextFields.map(key => [key, ''])),
    ...Object.fromEntries(monsterNumberFields.map(key => [key, 0])),
    name: 'Orc Hunter (Elite)', nameIt: 'Cacciatore Orco (Élite)', nameItAuto: true, source: 'Pathfinder NPC Core', adjustment: 'elite',
} as unknown as GMMonster;

beforeAll(() => {
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ t: (key: string) => itDict[key] ?? key, language: 'it' })) as never);
});
afterAll(() => { vi.restoreAllMocks(); });

let root: Root;
let container: HTMLDivElement;
afterEach(async () => { await act(async () => { root.unmount(); }); container.remove(); });

/** Scrive nel campo di testo con l'etichetta data (input controllato di React) e torna il mostro passato a `onChange`. */
async function typeInto(label: string, value: string): Promise<GMMonster> {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    const changes: GMMonster[] = [];
    await act(async () => { root.render(<GMMonsterEditor monster={eliteCopy} onChange={m => changes.push(m)} />); });
    const field = [...container.querySelectorAll('.gm-fields > label')].find(l => l.firstChild?.textContent?.trim() === label);
    const input = field?.querySelector('input') as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    await act(async () => {
        setter.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(changes).toHaveLength(1);
    return changes[0];
}

describe('editor dei mostri: segno del nome italiano composto dall\'app', () => {
    it('il GM cambia «Nome (italiano)»: il segno sparisce e vince il suo nome, anche in sessione', async () => {
        const edited = await typeInto(itDict['gm.nameIt'], 'Il capo dei cacciatori');
        expect(edited.nameIt).toBe('Il capo dei cacciatori');
        expect(edited.nameItAuto).toBeUndefined();
        expect(autoAdjustedName(edited)).toBeUndefined();
        expect(writtenMonsterName(edited, 'it')).toBe('Il capo dei cacciatori');
    });

    it('rev. #521 B2: il GM cambia «Nome (inglese)» in «Bob (Elite)»: il segno sparisce e a schermo c\'è lo stesso nome del campo italiano', async () => {
        const edited = await typeInto(itDict['gm.name'], 'Bob (Elite)');
        expect(edited.name).toBe('Bob (Elite)');
        expect(edited.nameItAuto).toBeUndefined();
        expect(autoAdjustedName(edited)).toBeUndefined();
        expect(shownMonsterName(edited, 'it')).toBe(edited.nameIt);
        expect(shownMonsterName(edited, 'it')).toBe('Cacciatore Orco (Élite)');
        expect(writtenMonsterName(edited, 'it')).toBe('Cacciatore Orco (Élite)');
    });

    async function renderNameIt(extra: Partial<GMMonster>) {
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
        const copy = { ...eliteCopy, name: 'Electric Eel', nameIt: '', nameItAuto: undefined, adjustment: undefined, ...extra } as GMMonster;
        const changes: GMMonster[] = [];
        // come nella pagina: il mostro cambiato torna all'editor
        function Stateful() {
            const [monster, setMonster] = useState(copy);
            return <GMMonsterEditor monster={monster} onChange={m => { changes.push(m); setMonster(m); }} />;
        }
        await act(async () => { root.render(<Stateful />); });
        const field = [...container.querySelectorAll('.gm-fields > label')].find(l => l.firstChild?.textContent?.trim() === itDict['gm.nameIt']);
        const input = field!.querySelector('input')!;
        const type = (value: string) => act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
            input.dispatchEvent(new Event('input', { bubbles: true }));
        });
        return { copy, changes, input, type };
    }

    it('QA n257: copia dell\'archivio senza nome italiano: il campo è già compilato, ma finché non si tocca non salva nulla', async () => {
        const { copy, changes, input } = await renderNameIt({});
        expect(input.value).toBe('Anguilla Elettrica');
        expect(changes).toHaveLength(0);
        // in sessione va ancora il nome inglese, che ogni giocatore traduce nella sua lingua
        expect(writtenMonsterName(copy, 'it')).toBe('Electric Eel');
    });

    it('QA n257: il nome precompilato si modifica e il salvataggio lo tiene', async () => {
        const { changes, type } = await renderNameIt({});
        await type('Anguilla del Lago');
        const saved = normalizeGMMonster(JSON.parse(JSON.stringify(changes.at(-1))));
        expect(saved?.nameIt).toBe('Anguilla del Lago');
    });

    it('QA n257: si può svuotare il campo senza che torni da solo', async () => {
        const { input, type } = await renderNameIt({});
        await type('');
        expect(input.value).toBe('');
    });

    it('QA n258 R4g: svuotato dal GM, dopo salvataggio e ricaricamento il campo resta vuoto', async () => {
        const { changes, type } = await renderNameIt({});
        await type('');
        const saved = cleanGMMonster(JSON.parse(JSON.stringify(changes.at(-1))));
        await act(async () => { root.unmount(); });
        container.remove();
        const reloaded = await renderNameIt(saved);
        expect(reloaded.input.value).toBe('');
    });

    it('QA n258 R4g: il precompilato non toccato non finisce nei dati, anche cambiando un altro campo', async () => {
        const { changes } = await renderNameIt({});
        const traits = [...container.querySelectorAll('.gm-fields > label')]
            .find(l => l.firstChild?.textContent?.trim() === itDict['gm.traits'])!.querySelector('input')!;
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(traits, 'animal');
            traits.dispatchEvent(new Event('input', { bubbles: true }));
        });
        const saved = cleanGMMonster(JSON.parse(JSON.stringify(changes.at(-1))));
        expect(saved.nameIt).toBe('');
        expect(saved.nameItCleared).toBeUndefined();
    });

    it('QA n257: un mostro creato a mano (senza fonte) non si precompila', async () => {
        const { input } = await renderNameIt({ source: '' });
        expect(input.value).toBe('');
    });

    it('un altro campo non tocca il segno', async () => {
        const edited = await typeInto(itDict['gm.traits'], 'orc, humanoid');
        expect(edited.nameItAuto).toBe(true);
        expect(writtenMonsterName(edited, 'it')).toBe('Orc Hunter (Elite)');
    });
});

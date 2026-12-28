// @vitest-environment happy-dom
/**
 * A character who is not a Rogue and has Poison Weapon (Assassin, Poisoner, Red Mantis Assassin, Rogue multiclass) opens the daily poisons from «Class mechanics»: without it
 * there was no counter and no poison tick.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Character } from '../../types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Modal = React.FC<{ isOpen: boolean; onClose: () => void; character: Character; onCharacterUpdate: (c: Character) => void }>;
let m: {
    sheet: (className: string, featIds: string[]) => Character;
    keys: (c: Character) => string[];
    RogueDailyModal: Modal;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
};
let container: HTMLDivElement;
let root: Root;

beforeAll(async () => {
    const types = await import('../../types');
    const data = await import('../../data');
    const host = await import('./ClassModalHost');
    const modal = await import('./RogueDailyModal');
    const lang = await import('../../hooks/useLanguage');
    m = {
        sheet: (className, featIds) => ({
            ...(types.createEmptyCharacter() as Character), level: 8, classId: data.classes.find(c => c.name === className)!.id,
            feats: featIds.map(featId => ({ featId, level: 6, source: 'class', slotType: 'class' }) as never),
        }),
        keys: c => host.getAvailableClassModals(c).map(x => x.key),
        RogueDailyModal: modal.RogueDailyModal,
        LanguageProvider: lang.LanguageProvider,
    };
}, 90_000);

beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    document.body.innerHTML = '';
    localStorage.clear();
});

describe('daily poisons without the Rogue class', () => {
    it('is offered to a Fighter with Poison Weapon, not to a Rogue and not without the feat', () => {
        expect(m.keys(m.sheet('Fighter', ['poison-weapon']))).toContain('rogue-daily');
        expect(m.keys(m.sheet('Fighter', []))).not.toContain('rogue-daily');
        expect(m.keys(m.sheet('Rogue', ['poison-weapon']))).not.toContain('rogue-daily');
    });

    it('counts one poison per character level and applies one', async () => {
        let saved: Character | undefined;
        localStorage.setItem('pf2e-language', 'it');
        await act(async () => {
            root.render(<m.LanguageProvider><m.RogueDailyModal isOpen onClose={() => undefined} character={m.sheet('Fighter', ['poison-weapon'])} onCharacterUpdate={c => { saved = c; }} /></m.LanguageProvider>);
        });
        expect(document.body.textContent).toContain('8/8');
        const apply = [...document.querySelectorAll('button')].find(b => b.textContent === 'Applica veleno')!;
        await act(async () => { apply.click(); });
        expect(saved?.roguePoisonWeaponApplied).toBe(true);
        expect(saved?.roguePoisonWeaponUsed).toBe(1);
    });
});

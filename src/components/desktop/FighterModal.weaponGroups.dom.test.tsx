// @vitest-environment happy-dom
/** Fuori lista del QA su 49c708b65 (f): «Gruppi Armi Avanzate» stampava lo slug del gruppo («sword»), anche in italiano. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { FighterModal } from './FighterModal';

const language = vi.hoisted(() => ({ current: 'it' as 'it' | 'en' }));
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ language: language.current, t: (k: string) => (language.current === 'it' ? itDict[k] : en[k]) ?? k }),
    useLocalizedName: () => (e: { name: string; nameIt?: string }) => e.nameIt || e.name,
}));
vi.mock('./CharacterChoiceModal', () => ({ ChoiceRow: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const fighter = (): Character => {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Fighter')!;
    c.level = 8;
    c.feats = [{ featId: 'advanced-weapon-training', level: 6, source: 'class', choices: ['sword'] }];
    return c;
};

async function groupBadges(): Promise<string[]> {
    await act(async () => {
        root.render(<FighterModal isOpen onClose={() => undefined} character={fighter()} onCharacterUpdate={() => undefined} />);
    });
    const tab = document.body.querySelectorAll('button.fighter-tab')[3] as HTMLButtonElement;
    await act(async () => { tab.click(); });
    return Array.from(document.body.querySelectorAll('.group-badge')).map(el => el.textContent ?? '');
}

describe('FighterModal: gruppo d\'armi avanzate', () => {
    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
        document.body.innerHTML = '';
        language.current = 'it';
    });

    it('in italiano il nome italiano del gruppo', async () => {
        expect(await groupBadges()).toEqual(['Spade']);
    });

    it('in inglese il nome con la maiuscola', async () => {
        language.current = 'en';
        expect(await groupBadges()).toEqual(['Sword']);
    });
});

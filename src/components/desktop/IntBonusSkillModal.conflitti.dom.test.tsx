// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { backgrounds } from '../../data';
import { createEmptyCharacter, type Character } from '../../types';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getLatestCharacter } from '../../utils/characterStorage';
import { IntBonusSkillModal } from './IntBonusSkillModal';

vi.mock('../../utils/characterStorage', () => ({ getLatestCharacter: vi.fn() }));
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
const apply = vi.fn();
const sheet = (name: string): Character => {
    const empty = createEmptyCharacter();
    return { ...empty, level: 5, abilityBoosts: { ...empty.abilityBoosts, levelUp: { 5: ['int'] } }, intBonusSkills: { 5: [name] } };
};
const show = (character: Character) => act(() => {
    root.render(<LanguageProvider><IntBonusSkillModal character={character} level={5} onClose={() => {}} onApply={apply} /></LanguageProvider>);
});
const confirm = () => container.querySelector<HTMLButtonElement>('.modal-footer .modal-btn-primary')!;
const pick = (name: string) => act(() => Array.from(container.querySelectorAll<HTMLElement>('.selection-list-item'))
    .find(e => e.textContent?.includes(name))!.click());
beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
});

it('Applica sostituisce Arcano anche con archivio senza data o data diversa a parità di scelte', () => {
    const c = sheet('Arcana');
    show(c);
    pick('Arcano');
    pick('Medicina');
    for (const updatedAt of [undefined, '2025-01-01T00:00:00Z']) {
        vi.mocked(getLatestCharacter).mockReturnValue(JSON.parse(JSON.stringify({ ...c, updatedAt })));
        act(() => confirm().click());
        expect(apply).toHaveBeenCalledWith({ 5: ['Medicine'] });
        apply.mockClear();
    }
});

it('Applica rilegge le scelte anche prima della notifica della scheda', () => {
    const c = sheet('Arcana');
    show(c);
    vi.mocked(getLatestCharacter).mockReturnValue({ ...c, intBonusSkills: { 5: ['Medicine'] } });
    act(() => confirm().click());
    expect(apply).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Riapri');
});

it('Applica avvisa se arriva una scelta diversa a finestra aperta', () => {
    const c = sheet('Arcana');
    show(c);
    show({ ...c, intBonusSkills: { 5: ['Medicine'] } });
    act(() => confirm().click());
    expect(apply).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Riapri');
});

it('il background rende Religione gratuita, si può solo sostituire', () => {
    const c = { ...sheet('Religion'), backgroundId: backgrounds.find(b => b.name === 'Acolyte')!.id };
    show(c);
    expect(confirm().disabled).toBe(true);
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Religione');
    pick('Religione');
    pick('Acrobazia');
    act(() => confirm().click());
    expect(apply).toHaveBeenCalledWith({ 5: ['Acrobatics'] });
});

// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { getClassIdByName } from '../../data/classMetadata';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { SkillActionsModal } from './SkillActionsModal';
import * as translations from '../../data/translations';

afterEach(() => {
    vi.restoreAllMocks();
    localStorage.removeItem('pf2e-language');
    vi.unstubAllGlobals();
});

it('il nome della Sapienza rimane letterale nella spiegazione', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.setItem('pf2e-language', 'it');
    const lore = 'Sapienza $& $$ {dc} {topics}';
    vi.spyOn(translations, 'getLoreNameIt').mockReturnValue(lore);
    const container = document.createElement('div');
    const root = createRoot(container);
    try {
        await act(async () => root.render(<LanguageProvider><SkillActionsModal isOpen onClose={() => undefined}
            skillName="History" characterProficiency="trained" /></LanguageProvider>));
        const title = container.querySelector<HTMLElement>('.action-title')!;
        await act(async () => title.click());
        expect(container.querySelector('.action-description')?.textContent).toContain(lore);
    } finally { act(() => root.unmount()); }
});

it.each([
    ['it', 'Ricordare Conoscenze', "enigma's-knowledge", "Conoscenza Enigmatica: puoi usare Conoscenza Spontanea con questa abilità (Ricordare Conoscenze come azione gratuita, una volta per round, usando Garanzia sul tiro)."],
    ['en', 'Recall Knowledge', '8cbSVw8RnVzy5USe', "Enigma's Knowledge: you can use Automatic Knowledge with this skill (free action Recall Knowledge, once per round, using Assurance on the check)."],
] as const)('Ricordare Conoscenze (%s) mostra la nota completa solo con il talento attivo', async (language, title, featId, note) => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.setItem('pf2e-language', language);
    const bard: Character = {
        ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 12,
        feats: [{ featId, level: 12, source: 'class', slotType: 'class' }],
    };
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    const show = (level: number) => act(async () => {
        root.render(
            <LanguageProvider>
                <SkillActionsModal isOpen onClose={() => undefined} skillName="Arcana"
                    characterProficiency="trained" character={{ ...bard, level }} />
            </LanguageProvider>,
        );
    });
    try {
        await show(12);
        const heading = Array.from(container.querySelectorAll<HTMLElement>('.action-title'))
            .find(el => el.textContent === title)!;
        await act(async () => heading.click());
        const description = () => heading.closest('.skill-action-card')!.querySelector('.action-description')!.textContent;
        expect(description()).toContain(note);
        if (language === 'it') expect(description()).not.toContain("Enigma's Knowledge");
        await show(11);
        expect(description()).not.toContain(note);
        await show(12);
        expect(description()).toContain(note);
    } finally {
        act(() => root.unmount());
        container.remove();
    }
});

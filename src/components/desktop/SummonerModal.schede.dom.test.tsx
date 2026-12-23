// @vitest-environment happy-dom
/** «Tutti gli Eidolon»: le schede mostravano solo nome e tradizione; ora hanno la prima frase della specializzazione. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { createEmptyCharacter } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { getSpecializationsForClass } from '../../data/classSpecializations';
import { SummonerModal } from './SummonerModal';

const current = vi.hoisted(() => ({ language: 'it' as 'it' | 'en' }));

vi.mock('../../hooks/useLanguage', async () => {
    const { it: italian } = await import('../../i18n/it');
    const { en: english } = await import('../../i18n/en');
    const t = (k: string) => ((current.language === 'it' ? italian : english) as Record<string, string>)[k] ?? k;
    return {
        useLanguage: () => ({ t, language: current.language }),
        useLocalizedName: () => (e: { name: string }) => e.name,
        useLocalizedFeatName: () => (n: string) => n, useLocalizedDescription: () => () => '', capitalizeFirst: (s: string) => s,
    };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { document.body.innerHTML = ''; });

/** Nome della scheda → testo della sua descrizione, nella linguetta Eidolon della finestra. */
async function cards(language: 'it' | 'en'): Promise<Map<string, string>> {
    current.language = language;
    const character = { ...createEmptyCharacter(), classId: getClassIdByName('Summoner')!, level: 1 };
    const root = createRoot(document.body.appendChild(document.createElement('div')));
    await act(async () => { root.render(<SummonerModal isOpen onClose={() => {}} character={character} onCharacterUpdate={() => {}} />); });
    const tab = [...document.querySelectorAll<HTMLButtonElement>('.summoner-tab')].find(b => b.textContent?.trim() === 'Eidolon')!;
    await act(async () => { tab.click(); });
    const found = new Map([...document.querySelectorAll('.eidolon-card')].map(card =>
        [card.querySelector('.eidolon-name')!.textContent!, card.querySelector('.eidolon-desc')!.textContent!]));
    await act(async () => { root.unmount(); });
    return found;
}

const specs = () => getSpecializationsForClass(getClassIdByName('Summoner')!).flatMap(type => type.options);

describe('finestra dell\'Evocatore: schede di «Tutti gli Eidolon»', () => {
    it.each(['it', 'en'] as const)('in «%s» ogni scheda ha la prima frase della propria specializzazione', async language => {
        const shown = await cards(language);
        expect(shown.size).toBe(15);
        for (const spec of specs()) {
            const name = language === 'it' ? spec.nameIt! : spec.name;
            const full = language === 'it' ? spec.descriptionIt! : spec.description;
            const text = shown.get(name)!;
            expect(text.length, name).toBeGreaterThan(60);
            expect(text.length, name).toBeLessThan(320);
            expect(full.startsWith(`${text} `), `${name}: ${text}`).toBe(true);
            expect(text, name).toMatch(/[a-zà-ù)]\.$/);
            expect(text, name).not.toMatch(/[\n<]|@UUID|Tradizione:|Tradition /);
        }
    });

    it('le frasi sono quelle intere, in italiano e in inglese', async () => {
        expect((await cards('it')).get('Eidolon Melma')).toBe('Il tuo eidolon è una semplice creatura di protoplasma tenuta insieme dalla magia e dalla tua mente.');
        document.body.innerHTML = '';
        expect((await cards('en')).get('Ooze Eidolon')).toBe('Your eidolon is a simple creature of protoplasm held together by magic and your mind.');
    });
});

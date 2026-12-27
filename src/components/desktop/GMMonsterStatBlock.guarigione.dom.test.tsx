// @vitest-environment happy-dom
/**
 * QA n263: la scheda della creatura in inglese leggeva «1d6 healing Hit Points». Il testo salvato resta così (è la chiave della
 * traduzione italiana): cambia solo quello mostrato.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCreature } from '../../data/creatureIndex';
import { loadContentTranslations } from '../../data/i18n';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import { showEnglishHealing } from '../../utils/pf2eAnnotationParser';
import { localizeMonsterForDisplay } from '../../utils/summonLocalization';
import { loadSummonTexts } from '../../utils/summonTexts';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ui = vi.hoisted(() => ({ language: 'en' }));
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({
        t: (key: string) => ((ui.language === 'it' ? itDict : enDict) as Record<string, string>)[key] ?? key,
        language: ui.language,
    }),
    useLocalizedName: () => (entity: { name: string; nameIt?: string }) => entity.nameIt || entity.name,
    useLocalizedRawDescription: () => (entity: { description: string; rawDescription?: string }) => entity.rawDescription || entity.description,
}));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rolls: [] }) }));

import { GMMonsterStatBlock } from './GMMonsterStatBlock';

let container: HTMLDivElement;
let root: Root;
beforeAll(async () => { await loadContentTranslations(); await loadSummonTexts(); });
beforeEach(() => {
    ui.language = 'en';
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
});

const ghoul = async () => foundryCreatureToGMMonster((await loadCreature('ghoul-stalker'))!, { id: 'db:ghoul-stalker' });
const render = async (language: 'en' | 'it') => {
    ui.language = language;
    const monster = await ghoul();
    await act(async () => { root.render(<GMMonsterStatBlock monster={localizeMonsterForDisplay(monster, language)} />); });
    return (container.textContent ?? '').replace(/\s+/g, ' ');
};

describe('guarigione nella scheda della creatura (QA n263)', () => {
    it('in inglese si legge «1d6 Hit Points»; il testo salvato non cambia', async () => {
        expect((await ghoul()).actions.find(a => a.name === 'Consume Flesh')!.text).toContain('regains 1d6 healing Hit Points');
        const text = await render('en');
        expect(text).toContain('regains 1d6 Hit Points');
        expect(text).not.toContain('healing Hit Points');
    });

    it('in italiano la traduzione si trova ancora', async () => {
        const text = await render('it');
        expect(text).toContain('Punti Ferita');
        expect(text).not.toContain('regains');
    });

    it.each(['en', 'it'] as const)('un mostro scritto a mano (senza fonte) si legge com\'è (%s)', async language => {
        ui.language = language;
        const archive = await ghoul();
        const written = {
            ...archive, id: 'a-mano', source: undefined,
            description: 'The shaman heals 3d8 healing to allies.',
            actions: [{ ...archive.actions[0], name: 'Mending Chant', nameIt: '', textIt: undefined, text: 'The shaman regains 2d6 healing.' }],
        };
        await act(async () => { root.render(<GMMonsterStatBlock monster={written} />); });
        const text = (container.textContent ?? '').replace(/\s+/g, ' ');
        expect(text).toContain('The shaman heals 3d8 healing to allies.');
        expect(text).toContain('The shaman regains 2d6 healing.');
    });

    it.each([
        ['The ghoul regains 3d6 healing Hit Points.', 'The ghoul regains 3d6 Hit Points.'],
        ['healed by acid (area 2d4 healing HP); slowed', 'healed by acid (area 2d4 HP); slowed'],
        ['restoring 2d8+8 vitality, healing Hit Points to it', 'restoring 2d8+8 Hit Points to it'],
        ['dunk itself in wax, healing 2d6 healing damage.', 'dunk itself in wax, healing 2d6 damage.'],
        ['recovers 20 × the spell\'s rank healing Hit Points', 'recovers 20 × the spell\'s rank Hit Points'],
        // not an old roll: left alone
        ['receiving 1d4 healing and a bonus', 'receiving 1d4 healing and a bonus'],
        ['1d6+2 healing damage', '1d6+2 healing damage'],
        ['The troll has fast healing 10 and void healing.', 'The troll has fast healing 10 and void healing.'],
    ])('resa di «%s»', (saved, shown) => {
        expect(showEnglishHealing(saved)).toBe(shown);
    });
});

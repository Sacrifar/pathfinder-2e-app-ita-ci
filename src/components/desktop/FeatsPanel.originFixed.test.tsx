// @vitest-environment happy-dom
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { ancestries, backgrounds, classes } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { getHeritages } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { applyBackgroundSelection } from '../../utils/characterSelections';
import { getOriginChoices } from '../../utils/originGrants';
import { foundrySlug } from '../../utils/foundrySlug';
import { FeatsPanel } from './FeatsPanel';

/* Revisione di #321, M1: il piano non chiede più la scelta fissata dal background o dal retaggio, e senza la casella il pannello
 * dei talenti ripiegava sul valore grezzo («Forest», «Blacksmithing», «Comedy» nell'interfaccia italiana). */
beforeAll(async () => { await loadContentTranslations(); }, 60000);
afterEach(() => { vi.unstubAllGlobals(); });

const human = () => ancestries.find(a => a.name === 'Human')!.id;
const fighter = () => classes.find(c => c.name === 'Fighter')!.id;
const fromBackground = (name: string, picks?: (id: string) => Record<string, string>): Character => {
    const background = backgrounds.find(b => b.name === name)!;
    const base = { ...createEmptyCharacter(), level: 1, ancestryId: human(), classId: fighter() } as Character;
    return recalculateCharacter({ ...applyBackgroundSelection(base, background.id, undefined, undefined)!, ...(picks ? { backgroundChoices: picks(background.id) } : {}) });
};
const fromHeritage = (name: string): Character => {
    const heritage = getHeritages().find(h => h.name === name)!;
    const ancestry = ancestries.find(a => foundrySlug(a.name) === heritage.ancestrySlug)!;
    return recalculateCharacter({ ...createEmptyCharacter(), level: 1, classId: fighter(), ancestryId: ancestry.id, heritageId: heritage.id } as Character);
};
const survival = (id: string): Record<string, string> => {
    const choice = getOriginChoices('background', id).find(c => c.flag === 'dedicatedDiver')!;
    return { dedicatedDiver: choice.options.find(o => o.value.includes('"survival"'))!.value };
};

/** Le parentesi che il pannello dei talenti scrive accanto ai nomi, nella lingua data */
const shown = (character: Character, language: 'it' | 'en'): string[] => {
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined });
    const markup = renderToStaticMarkup(<LanguageProvider><FeatsPanel character={character} onFeatClick={vi.fn()} hideBrowse /></LanguageProvider>);
    const document = new DOMParser().parseFromString(markup, 'text/html');
    return [...document.querySelectorAll('.feat-choices')].map(e => e.textContent!.trim());
};

const ORIGINS: Array<[string, () => Character, string, string]> = [
    ['Dendrologist', () => fromBackground('Dendrologist'), 'Foresta', 'Forest'],
    ['Outskirt Dweller', () => fromBackground('Outskirt Dweller'), 'Foresta', 'Forest'],
    ['Dedicated Delver con Sopravvivenza', () => fromBackground('Dedicated Delver', survival), 'Sotterraneo', 'Underground'],
    ['retaggio Deep Orc', () => fromHeritage('Deep Orc'), 'Sotterraneo', 'Underground'],
    ['Witchlight Follower', () => fromBackground('Witchlight Follower'), 'Palude', 'Swamp'],
    ['retaggio Woodstalker Lizardfolk', () => fromHeritage('Woodstalker Lizardfolk'), 'Sottobosco', 'Underbrush'],
    ['Alloysmith', () => fromBackground('Alloysmith'), 'Forgiatura', 'Blacksmithing'],
    ['Merabite Prodigy', () => fromBackground('Merabite Prodigy'), 'Alchimia', 'Alchemy'],
    ['Toymaker', () => fromBackground('Toymaker', () => ({ toymaker: 'tailoring' })), 'Sartoria', 'Tailoring'],
    ['Clown', () => fromBackground('Clown'), 'Commedia', 'Comedy'],
];

describe('pannello dei talenti: la scelta fissata da un’origine si legge nella lingua dell’interfaccia', () => {
    it.each(ORIGINS)('%s', (_origin, build, inItalian, inEnglish) => {
        const character = build();
        expect(shown(character, 'it')).toContain(`(${inItalian})`);
        expect(shown(character, 'en')).toContain(`(${inEnglish})`);
    });

    it('le abilità restano col loro nome', () => {
        expect(shown(fromBackground('Farmhand'), 'it')).toContain('(Atletica)');
    });
});

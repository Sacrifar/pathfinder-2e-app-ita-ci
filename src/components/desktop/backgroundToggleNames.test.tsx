import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { LanguageProvider } from '../../hooks/useLanguage';
import { ancestries } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { getBackgrounds } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { collectSituationalEffects, groupsForPanel } from '../../utils/situationalEffects';
import { getOriginChoices } from '../../utils/originGrants';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';

/* Guardia su tutti i background: ogni interruttore che un background porta nel pannello situazionale ha un nome italiano. Senza una
 * chiave `situational.situation.<atomo>` il pannello mostra lo slug in inglese («Make A Wish»), uguale nelle due lingue. */
beforeAll(async () => { await loadContentTranslations(); }, 60000);
afterEach(() => { vi.unstubAllGlobals(); });

const human = () => ancestries.find(a => a.name === 'Human')!.id;
/** Senza classe né retaggio: ogni riga del pannello viene dal background (o dal talento che il background dà) */
const sheet = (backgroundId: string | undefined, backgroundChoices: Record<string, string> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), level: 20, ancestryId: human(), ...(backgroundId ? { backgroundId } : {}), backgroundChoices });
/** Tutte le combinazioni delle scelte di un background, anche non fatte */
const pickSets = (id: string) => getOriginChoices('background', id)
    .reduce<Array<Record<string, string>>>((sets, c) => sets.flatMap(s => [s, ...c.options.map(o => ({ ...s, [c.flag]: o.value }))]), [{}]);
const toggles = (character: Character) => groupsForPanel(collectSituationalEffects(character).groups).map(g => g.toggle);
/** I titoli delle righe come li mostra il pannello nella lingua chiesta, nell'ordine dei gruppi */
const titles = (character: Character, language: 'it' | 'en'): string[] => {
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined });
    const html = renderToStaticMarkup(<LanguageProvider><SituationalEffectsPanel character={character} onCharacterUpdate={() => undefined} /></LanguageProvider>);
    // solo le righe con l'interruttore (un'etichetta subito dentro il riquadro): i riquadri dei modificatori facoltativi hanno un
    // titolo fisso e non sono interruttori
    return [...html.matchAll(/<div class="situational-group(?: on)?"><label[^>]*>[\s\S]*?<strong>([^<]*)<\/strong>/g)].map(m => m[1]);
};

describe('interruttori dei background nel pannello italiano', () => {
    it('ogni interruttore ha un nome italiano', () => {
        expect(toggles(sheet(undefined)), 'senza background il pannello non ha righe').toEqual([]);
        const seen = new Set<string>();
        const english: string[] = [];
        // solo i background con regole che possono portare una riga
        for (const background of getBackgrounds().filter(b => (b.rules ?? []).some(r => r.predicate !== undefined || r.key === 'RollOption'))) {
            for (const picks of pickSets(background.id)) {
                const character = sheet(background.id, picks);
                const groups = toggles(character);
                if (groups.every(toggle => seen.has(`${background.name} | ${toggle}`))) continue;
                const italian = titles(character, 'it');
                const inEnglish = titles(character, 'en');
                expect(italian, background.name).toHaveLength(groups.length);
                groups.forEach((toggle, i) => {
                    seen.add(`${background.name} | ${toggle}`);
                    if (italian[i] === inEnglish[i]) english.push(`${background.name} | ${toggle} | ${italian[i]}`);
                });
            }
        }
        expect([...new Set(english)]).toEqual([]);
        // la guardia vede davvero le righe: se non ne trovasse più, il controllo qui sopra sarebbe vuoto
        expect([...seen]).toEqual(expect.arrayContaining(['Wished Alive | make-a-wish', 'Close Ties | self:effect:bickering-family']));
    }, 120000);
});

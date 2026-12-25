import { renderToStaticMarkup as renderStatic } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { LanguageProvider } from '../../hooks/useLanguage';
import { ancestries, getHeritagesForAncestry } from '../../data';
import { getFeats, getHeritages } from '../../data/pf2e-loader';
import { customHeritageToLoaded, deriveCustomFeatCategory } from '../../data/customPackLoaded';
import { getInvalidAncestryFeats } from '../../utils/ignoredFeats';
import type { CustomHeritage } from '../../types/customPack';
import { FeatBrowser } from './FeatBrowser';

/* QA del lotto E1, difetto A: «Awakened Animal» e' l'unica stirpe con uno spazio nel nome, mentre eredita' e tratti dei
 * talenti usano lo slug Foundry «awakened-animal». Ogni confronto col nome in minuscolo restava a vuoto. */
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const ancestry = (name: string) => ancestries.find(a => a.name === name)!;
const ANIMAL_HERITAGES = ['Climbing Animal', 'Flying Animal', 'Running Animal', 'Swimming Animal'];
const animalFeat = () => getFeats().find(f => f.category === 'ancestry' && f.level === 1 && f.traits.includes('awakened-animal'))!;
const withFeat = (ancestryName: string, featId: string): Character => ({
    ...createEmptyCharacter(), ancestryId: ancestry(ancestryName).id, level: 1,
    feats: [{ featId, level: 1, source: 'ancestry', slotType: 'ancestry' }],
} as Character);

describe('Animale Risvegliato: eredita’ e talenti della stirpe', () => {
    it('offre le sue 4 eredità, per id della stirpe e per nome', () => {
        expect(getHeritagesForAncestry(ancestry('Awakened Animal').id).map(h => h.name).sort()).toEqual(ANIMAL_HERITAGES);
        expect(getHeritagesForAncestry('Awakened Animal').map(h => h.name).sort()).toEqual(ANIMAL_HERITAGES);
    });

    it('nessuna eredità del gioco resta senza una stirpe che la offra', () => {
        const offerte = new Set(ancestries.flatMap(a => getHeritagesForAncestry(a.id).map(h => h.name)));
        const orfane = getHeritages().filter(h => h.ancestrySlug && !offerte.has(h.name)).map(h => h.name);
        expect(orfane).toEqual([]);
    });

    it('il browser dei talenti di stirpe mostra i talenti dell’Animale Risvegliato', () => {
        const id = ancestry('Awakened Animal').id;
        const markup = renderStatic(<LanguageProvider>
            <FeatBrowser onClose={() => undefined} onSelect={() => undefined} filterCategory="ancestry" ancestryId={id}
                characterLevel={1} character={{ ...createEmptyCharacter(), ancestryId: id } as Character} />
        </LanguageProvider>);
        expect(markup).toContain(`>${animalFeat().name}<`);
    });

    it('un talento dell’Animale Risvegliato resta valido per lui e non per un Umano', () => {
        const feat = animalFeat();
        expect(getInvalidAncestryFeats(withFeat('Awakened Animal', feat.id))).toEqual([]);
        expect(getInvalidAncestryFeats(withFeat('Human', feat.id)).map(f => f.featId)).toEqual([feat.id]);
    });

    it('pacchetto personalizzato: eredità e talento scritti col nome della stirpe', () => {
        const heritage = customHeritageToLoaded({ id: 'custom:talking', name: 'Talking Animal', ancestry: 'Awakened Animal', traits: [], description: 'x' } as unknown as CustomHeritage);
        expect(heritage.ancestrySlug).toBe('awakened-animal');
        for (const written of ['Awakened Animal', 'awakened-animal']) expect(deriveCustomFeatCategory({ traits: [written] }), written).toBe('ancestry');
    });
});

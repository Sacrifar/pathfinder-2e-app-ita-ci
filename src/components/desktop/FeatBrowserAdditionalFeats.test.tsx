import { renderToStaticMarkup as renderStatic } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { FeatBrowser } from './FeatBrowser';
import { FEAT_KINDS, type FeatKind } from '../../utils/featKinds';

// Real provider, language read from a stubbed localStorage: the suite runs with isolate:false, so a vi.mock of
// useLanguage does not reach modules (FeatBrowser, DetailModal) already cached by an earlier test file in the same worker.
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });
const renderToStaticMarkup = (element: React.ReactElement) => renderStatic(<LanguageProvider>{element}</LanguageProvider>);

const dedicationId = (name: string) => getFeats().find(f => f.name === name)!.id;
const withDedication = (dedication: string, archetype: string, level = 8): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level,
    // Dedizione a mano nello slot archetipo: serve Archetipo Gratuito acceso (spento non conta)
    variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true },
    feats: [{ featId: dedicationId(dedication), level: 2, source: 'class', slotType: 'archetype' }],
    archetypeDedications: { [archetype]: { dedicationLevel: 2, featsCount: 1 } },
} as Character);
// The picker splits the feats in tabs: render every tab and join them
const renderSlot = (character: Character, slotLevel: number, kind?: FeatKind) => (kind ? [kind] : FEAT_KINDS).map(k => renderToStaticMarkup(
    <FeatBrowser onClose={() => undefined} onSelect={() => undefined} character={character} characterLevel={slotLevel}
        filterCategory="class" archetypeOnly initialKindTab={k} />)).join('');

describe('Archetype slot lists the Additional Feats of the archetype', () => {
    it('Wrestler: Crushing Grab, Combat Grab, Snagging Strike (4th) and the archetype\'s own feats', () => {
        const markup = renderSlot(withDedication('Wrestler Dedication', 'wrestler'), 4);
        for (const name of ['Crushing Grab', 'Combat Grab', 'Snagging Strike', 'Suplex', 'Elbow Breaker', 'Disengaging Twist']) {
            expect(markup, name).toContain(`>${name}<`);
        }
    });

    it('a character without the Wrestler Dedication is not offered Crushing Grab', () => {
        expect(renderSlot(withDedication('Wizard Dedication', 'wizard'), 4)).not.toContain('>Crushing Grab<');
    });

    it('Additional Feats of another category (Venture-Gossip: Gossip Lore, a skill feat) are listed too', () => {
        const markup = renderSlot(withDedication('Venture-Gossip Dedication', 'venture-gossip'), 4);
        expect(markup).toContain('>Gossip Lore<');
    });
});

describe('Archetype slot keeps Dedications and archetype feats in separate tabs', () => {
    const wrestler = withDedication('Wrestler Dedication', 'wrestler');

    it('the Dedications tab lists Dedications only, the archetype tab the feats of the archetype', () => {
        const dedications = renderSlot(wrestler, 4, 'dedication');
        const archetype = renderSlot(wrestler, 4, 'archetype');
        expect(dedications).toContain('>Wizard Dedication<');
        expect(dedications).not.toContain('>Crushing Grab<');
        expect(archetype).toContain('>Crushing Grab<');
        expect(archetype).not.toContain('>Wizard Dedication<');
    });

    it('shows the tabs with the number of feats of each', () => {
        const markup = renderSlot(wrestler, 4, 'archetype');
        expect(markup).toContain('role="tablist"');
        expect(markup).toMatch(/aria-selected="true"[^>]*>Archetype feats<span class="feat-kind-count">\d+<\/span>/);
        expect(markup).toMatch(/>Dedications<span class="feat-kind-count">\d+<\/span>/);
    });
});

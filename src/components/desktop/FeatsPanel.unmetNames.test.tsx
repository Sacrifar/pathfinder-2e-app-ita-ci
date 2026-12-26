// Lotto 3E: l'avviso «Prerequisito non soddisfatto» nomina la Dedizione nella lingua della scheda
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getUnmetDedicationFeats } from '../../utils/unmetFeatPrereqs';
import { FeatsPanel } from './FeatsPanel';

let lingua = 'it';
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => lingua, setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); lingua = 'it'; });

// «Vigilant Mask» non conta: serve un talento d'archetipo che richiede Vigilante Dedication
const hero = (): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 12,
    feats: [{ featId: 'minion-guise', level: 12, source: 'class' }],
});
const render = (c: Character) => renderToStaticMarkup(<LanguageProvider><FeatsPanel character={c} onFeatClick={vi.fn()} hideBrowse /></LanguageProvider>);

describe('avviso della Dedizione mancante', () => {
    it('il personaggio di prova ha davvero un talento senza la sua Dedizione', () => {
        expect(getUnmetDedicationFeats(hero()).flatMap(u => u.missing)).toContain('Vigilante Dedication');
    });

    it('in italiano il nome della Dedizione è tradotto', () => {
        const markup = render(hero());
        expect(markup).toContain('Dedizione del Vigilante');
        expect(markup).not.toContain('Vigilante Dedication');
    });

    it('in inglese resta quello dei dati', () => {
        lingua = 'en';
        expect(render(hero())).toContain('Vigilante Dedication');
    });
});

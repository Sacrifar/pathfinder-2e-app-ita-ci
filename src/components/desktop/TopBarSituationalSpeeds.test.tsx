import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { _resetSessionLazyForTests, hasStoredSession } from '../../services/sessionLazy';
import { TopBar } from './TopBar';

// Lascia attivo il vero SessionLink e osserva l'import prima che parta Firebase.
const importGmSession = vi.hoisted(() => vi.fn(() => ({ activeSession: () => null })));
vi.mock('../../services/gmSession', () => importGmSession());
vi.mock('../../services/firebase', () => ({ auth: {} }));

// Velocità situazionali (conditionalSpeeds) in chiaro nella testata desktop, come la riga «Situazionale: …» del mobile
// (prima stavano solo nel tooltip). In italiano in metri (5 ft = 1,5 m).

let lang: 'en' | 'it' = 'en';
const render = (props: Partial<React.ComponentProps<typeof TopBar>>) => {
    vi.stubGlobal('localStorage', { getItem: (key: string) => key === 'pf2e-language' ? lang : null, setItem: () => undefined });
    return renderToStaticMarkup(
        <LanguageProvider>
            <DiceRollerProvider>
                <TopBar characterName="Test" className="Kineticist" level={8} speed={25} onMenuClick={() => undefined} onRestClick={() => undefined} {...props} />
            </DiceRollerProvider>
        </LanguageProvider>,
    ).replace(/<!-- -->/g, '');
};
afterEach(() => {
    lang = 'en';
    _resetSessionLazyForTests();
    vi.unstubAllGlobals();
});

describe('TopBar: velocità situazionali visibili', () => {
    const conditional = [{ type: 'fly' as const, value: 30, source: 'Arcane Propulsion' }];

    it('Hindering is a separate speed detail, localized even with no situational speeds', () => {
        expect(render({ speed: 20, hinderingPenalty: -5 })).toContain('20 ft. Hindering -5 ft');
        lang = 'it';
        const html = render({ speed: 20, hinderingPenalty: -5 });
        expect(html).toContain('6 m. Ingombrante -1,5 m');
        expect(html).toContain('<small> · Ingombrante -1,5 m</small>');
    });

    it('con la sola lingua italiana salvata il render non carica la sessione GM', async () => {
        lang = 'it';
        render({ conditionalSpeeds: conditional });
        await vi.dynamicImportSettled();
        expect(importGmSession).not.toHaveBeenCalled();
        expect(hasStoredSession()).toBe(false);
    });

    it('inglese: testo visibile «Situazionale» nel riquadro Velocità, non solo nel title', () => {
        const html = render({ conditionalSpeeds: conditional });
        expect(html).toMatch(/<small> · Situational: [^<]*fly 30 ft[^<]*\(Arcane Propulsion\)<\/small>/i);
    });

    it('italiano: «Situazionale: …» con la distanza in metri (30 ft = 9 m)', () => {
        lang = 'it';
        const html = render({ speed: 25, conditionalSpeeds: conditional });
        expect(html).toContain('7,5 m');
        // B531: il nome della fonte in italiano, non «Arcane Propulsion»
        expect(html).toMatch(/<small> · Situazionale: [^<]*9 m[^<]*\(Propulsione Arcana\)<\/small>/);
        expect(html).not.toMatch(/<small>[^<]*Arcane Propulsion/);
        expect(html).not.toMatch(/<small>[^<]*\bft\b/);
    });

    it('il riquadro Velocità può restringersi con i puntini come i sensi, e il title ha il testo completo', () => {
        const html = render({ conditionalSpeeds: conditional });
        expect(html).toMatch(/class="physical-stat physical-stat-optional" title="25 ft\. Situational: [^"]*Arcane Propulsion/);
    });

    it('senza velocità situazionali: nessun testo in più e il riquadro resta quello di prima', () => {
        const html = render({});
        expect(html).not.toMatch(/Situational/i);
        expect(html).toContain('<div class="physical-stat"><span class="physical-label">Speed</span>');
    });

    it('le velocità sempre attive (volo da effetto) restano nel valore normale, senza «Situazionale»', () => {
        const html = render({ otherSpeeds: { fly: 30 } });
        expect(html).toContain('25 ft, ');
        expect(html).not.toMatch(/Situational/i);
    });
});

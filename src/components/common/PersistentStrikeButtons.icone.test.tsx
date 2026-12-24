import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
import { PersistentStrikeButtons } from './PersistentStrikeButtons';

// QA con login (fg), KO icone: il tipo del danno persistente dei Colpi si vede come ICONA (con title e nome accessibile), come il resto dell'app,
// e non a parole nel testo visibile del pulsante. Da QA finale FL9 la parola c'è anche nel markup (`.sidebar-sr-only`), nascosta da 768 px in su:
// solo il telefono la mostra, perché al tocco il title non si apre.
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice: vi.fn() }) }));

const ammo: OptionalRollModifier = {
    id: 'p1', name: 'Elemental Ammunition (Moderate, Fire)', source: 'Elemental Ammunition (Moderate, Fire)', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
    persistentRoll: { base: '2d4', multiplies: true, damageType: 'fire', criticalOnly: false, nonCriticalOnly: false },
};
// Una fonte il cui nome porta il tipo a parole («(1d8 fuoco persistente)»): il pulsante la mostra con l'icona
const boost: OptionalRollModifier = {
    id: 'typed-source', name: 'Typed Source (1d8 persistent fire)', source: 'Typed Source (1d8 persistent fire)', sourceIt: 'Fonte Tipizzata (1d8 fuoco persistente)',
    bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
    persistentRoll: { base: '1d8', multiplies: true, damageType: 'fire', criticalOnly: false, nonCriticalOnly: false },
};
const render = (language: 'en' | 'it', mods: OptionalRollModifier[]) => {
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined });
    return renderToStaticMarkup(<LanguageProvider><PersistentStrikeButtons mods={mods} strikeName="Pugno" /></LanguageProvider>);
};
/** Il testo che si vede da 768 px in su: niente tag, niente attributi (title, aria-label), niente parole nascoste alla vista */
const visible = (html: string) => html.replace(/<span class="sidebar-sr-only">[^<]*<\/span>/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
/** Le parole che il telefono mostra accanto alle icone */
const phoneWords = (html: string) => [...html.matchAll(/class="damage-type-icon is-persistent"[^>]*>.*?<span class="sidebar-sr-only">([^<]*)<\/span>/g)].map(m => m[1]);
const buttons = (html: string) => html.split('<button').slice(1);

describe('pulsanti del danno persistente dei Colpi: il tipo è un\'icona', () => {
    it('munizione elementale (IT): ogni pulsante ha l\'icona del fuoco con title «fuoco»; la parola non è nel testo visibile', () => {
        const html = render('it', [ammo]);
        const list = buttons(html);
        expect(list).toHaveLength(3);
        for (const b of list) {
            expect(b).toContain('class="damage-type-icon is-persistent" title="fuoco"');
            expect(phoneWords(b)).toEqual(['fuoco']);
            // nome accessibile: la parola resta nell'aria-label del pulsante e nell'icona
            expect(b).toMatch(/aria-label="[^"]*fuoco/);
        }
        expect(visible(html)).not.toMatch(/\bfuoco\b/);
        // il nome dell'oggetto (maiuscolo, «Moderate, Fuoco») non è un tipo di danno: resta com'è
        expect(visible(html)).toContain('Munizioni Elementali');
    });

    it('fonte col tipo nel nome (IT): neanche quel «fuoco» resta a parole', () => {
        const html = render('it', [boost]);
        expect(visible(html)).not.toMatch(/\bfuoco\b/);
        expect(visible(html)).toContain('Fonte Tipizzata');
        expect(buttons(html)[0]).toContain('title="fuoco"');
        // sul telefono si leggono sia il tipo del pulsante sia quello scritto nel nome della fonte
        expect(phoneWords(buttons(html)[0])).toEqual(['fuoco', 'fuoco']);
    });

    it('inglese: stessa cosa con «fire»', () => {
        const html = render('en', [ammo]);
        expect(buttons(html)[0]).toContain('class="damage-type-icon is-persistent" title="fire"');
        expect(phoneWords(buttons(html)[0])).toEqual(['fire']);
        expect(visible(html)).not.toMatch(/\bfire\b/);
    });

    it('il title del pulsante dice formula e tipo a parole (per chi non vede l\'icona)', () => {
        expect(buttons(render('it', [ammo]))[1]).toContain('title="(2d4) ×2 fuoco"');
    });
});

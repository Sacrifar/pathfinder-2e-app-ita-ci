import { describe, expect, it } from 'vitest';
import {
    GM_MOBILE_VIEW_STORAGE_KEY,
    GM_MOBILE_VIEWS,
    initialMobileView,
    readMobileView,
    shownMobileView,
    usesGMMobileChrome,
    writeMobileView,
} from './gmMobileView';

function memoryStorage(initial?: Record<string, string>) {
    const store = new Map<string, string>(Object.entries(initial ?? {}));
    return {
        store,
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => { store.set(k, v); },
    };
}

describe('initialMobileView', () => {
    it('nessuna vista salvata: Iniziativa', () => {
        expect(initialMobileView(null)).toBe('initiative');
    });

    it('la vista salvata vince sul default', () => {
        expect(initialMobileView('search')).toBe('search');
        expect(initialMobileView('monster')).toBe('monster');
        expect(initialMobileView('session')).toBe('session');
        expect(initialMobileView('initiative')).toBe('initiative');
    });

    it('un valore salvato non valido si ignora', () => {
        expect(initialMobileView('tracker')).toBe('initiative');
        expect(initialMobileView(3)).toBe('initiative');
    });
});

describe('shownMobileView', () => {
    it('vista salvata Iniziativa e sessione che arriva dopo il montaggio: da Sessione si passa a Iniziativa senza altre scelte', () => {
        const chosen = initialMobileView('initiative'); // al montaggio la sessione non è ancora nota
        expect(shownMobileView(chosen, false)).toBe('session');
        expect(shownMobileView(chosen, true)).toBe('initiative');
    });

    it('senza sessione e senza vista salvata si vede Sessione', () => {
        expect(shownMobileView(initialMobileView(null), false)).toBe('session');
    });

    it('l\'Iniziativa senza sessione mostra la vista Sessione, il resto resta com\'è', () => {
        expect(shownMobileView('initiative', false)).toBe('session');
        expect(shownMobileView('initiative', true)).toBe('initiative');
        expect(shownMobileView('monster', false)).toBe('monster');
        expect(shownMobileView('search', false)).toBe('search');
        expect(shownMobileView('session', false)).toBe('session');
    });
});

describe('readMobileView / writeMobileView', () => {
    it('scrive la vista scelta con la chiave unica e la rilegge', () => {
        const storage = memoryStorage();
        for (const view of GM_MOBILE_VIEWS) {
            writeMobileView(view, storage);
            expect(storage.store.get(GM_MOBILE_VIEW_STORAGE_KEY)).toBe(view);
            expect(readMobileView(storage)).toBe(view);
        }
    });

    it('valore mancante o non valido: null', () => {
        expect(readMobileView(memoryStorage())).toBeNull();
        expect(readMobileView(memoryStorage({ [GM_MOBILE_VIEW_STORAGE_KEY]: 'altro' }))).toBeNull();
    });

    it('storage che lancia: nessuna eccezione, né in lettura né in scrittura', () => {
        const broken = {
            getItem: () => { throw new Error('SecurityError'); },
            setItem: () => { throw new Error('QuotaExceededError'); },
        };
        expect(readMobileView(broken)).toBeNull();
        expect(() => writeMobileView('search', broken)).not.toThrow();
    });
});

describe('usesGMMobileChrome', () => {
    it('solo il pannello dei mostri sostituisce la navigazione globale', () => {
        expect(usesGMMobileChrome('/gm/monsters')).toBe(true);
        expect(usesGMMobileChrome('/gm/monsters/')).toBe(true);
        expect(usesGMMobileChrome('/characters')).toBe(false);
        expect(usesGMMobileChrome('/browse/feats')).toBe(false);
        expect(usesGMMobileChrome('/gm')).toBe(false);
        expect(usesGMMobileChrome('/gm/monstersx')).toBe(false);
    });
});

// Dizionari dell'interfaccia caricati su richiesta (avvio leggero, passo 2): `en.ts` e `it.ts` (~460 KB ciascuno) non stanno piu'
// nel chunk di avvio. Si scarica solo la lingua attiva prima del primo render; l'altra al cambio di lingua.
// Modulo foglia: nessun import statico dei dizionari (altrimenti tornerebbero nel chunk di avvio).
export type DictionaryLanguage = 'en' | 'it';
export type Dictionary = Record<string, string>;

// Cache sull'oggetto globale: un test che fa `vi.resetModules()` rivaluta questo modulo (cache vuota) mentre i dizionari sono gia' in memoria;
// senza, il LanguageProvider del test non renderebbe nulla finche' non rilegge il dizionario. In produzione e' una cache come un'altra.
const holder = globalThis as { __pf2eUiDictionaries?: Partial<Record<DictionaryLanguage, Dictionary>> };
const cache: Partial<Record<DictionaryLanguage, Dictionary>> = (holder.__pf2eUiDictionaries ??= {});
const pending: Partial<Record<DictionaryLanguage, Promise<Dictionary>>> = {};

/** Dizionario gia' caricato (sincrono), o `undefined` se non c'e' ancora. */
export function peekDictionary(language: DictionaryLanguage): Dictionary | undefined {
    return cache[language];
}

/** Registra un dizionario gia' in memoria (setup dei test: il primo render del provider resta sincrono). */
export function registerDictionary(language: DictionaryLanguage, dictionary: Dictionary): void {
    cache[language] = dictionary;
}

/** Test: toglie un dizionario dalla cache (per provare i percorsi asincroni del LanguageProvider). */
export function _clearDictionaryForTests(language: DictionaryLanguage): void {
    delete cache[language];
    delete pending[language];
}

/** Scarica (una volta) il dizionario della lingua. Un errore di rete non resta in cache: la chiamata dopo riprova. */
export function loadDictionary(language: DictionaryLanguage): Promise<Dictionary> {
    const ready = cache[language];
    if (ready) return Promise.resolve(ready);
    const inFlight = pending[language];
    if (inFlight) return inFlight;
    const request = (language === 'it' ? import('./it').then((m) => m.it) : import('./en').then((m) => m.en))
        .then((dictionary) => {
            cache[language] = dictionary;
            delete pending[language];
            return dictionary;
        })
        .catch((err) => {
            delete pending[language];
            throw err;
        });
    pending[language] = request;
    return request;
}

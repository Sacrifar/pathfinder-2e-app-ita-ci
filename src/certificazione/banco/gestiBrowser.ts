import type { ComandoBrowser } from './copioneBrowser';

// Condiviso con il finale Node, che non carica i dati di gioco.
export const gestiBrowser = Object.keys({
    nuovo: true, stirpe: true, background: true, classe: true, retaggio: true, 'talento retaggio': true,
    specializzazione: true, 'aumenti iniziali': true, aumenti: true, addestramento: true, abilità: true,
    talento: true, concessione: true, sostituzioni: true, scelta: true, intelligenza: true, lingue: true,
    repertorio: true, livello: true, salva: true, firma: true, incantesimo: true,
    racket: true, divinità: true, compagno: true, formula: true,
    ramo: true, maestria: true, specialità: true,
    istinto: true, finestra: true, 'abilità extra': true,santità: true, preparato: true, 'scelta classe': true,
} satisfies Record<ComandoBrowser['a'], true>);

/**
 * Registro nominale degli scarti noti dei controlli su tutti i dati. Una voce per scarto, con il motivo:
 *  - `eccezione`: il testo dell'app è giusto, è il confronto a non poterlo sapere;
 *  - `difetto`: errore vero dell'app non ancora corretto (il banco non corregge). Quando si corregge, la voce diventa rossa e va tolta.
 * La firma dev'essere esatta: se lo scarto cambia, la voce non lo copre più. Gravità e casi minimi: docs/report/banco-dati.md.
 */
export interface Noto { scarto: string[]; tipo: 'eccezione' | 'difetto'; motivo: string }

/** Ciò che non torna fra gli scarti trovati e il registro: scarti nuovi o cambiati, voci del registro superate */
export function fuoriRegistro(trovati: Record<string, string[]>, registro: Record<string, Noto>, ambito: RegExp): string[] {
    const nuovi = Object.entries(trovati).flatMap(([voce, scarto]) => {
        const noto = registro[voce];
        if (!noto) return [`nuovo: ${voce} | ${scarto.join(' ;; ')}`];
        return JSON.stringify(noto.scarto) === JSON.stringify(scarto) ? [] : [`cambiato: ${voce} | ${scarto.join(' ;; ')} (nel registro: ${noto.scarto.join(' ;; ')})`];
    });
    const superati = Object.keys(registro).filter(voce => ambito.test(voce) && !trovati[voce]).map(voce => `superato, da togliere dal registro: ${voce}`);
    return [...nuovi, ...superati];
}

const eccezione = (motivo: string, ...scarto: string[]): Noto => ({ scarto, tipo: 'eccezione', motivo });
const difetto = (motivo: string, ...scarto: string[]): Noto => ({ scarto, tipo: 'difetto', motivo });

// ---- Punto 3: danni degli incantesimi ----

export const SCARTI_DANNI: Record<string, Noto> = {
    'spells/f8hRqLJaxBVhF1u0 Acid Arrow': eccezione('il persistente sta solo nel testo: l\'app lo aggiunge apposta (SPELL_PERSISTENT_FROM_TEXT) e la formula coincide col testo', 'dal rango 2 (9 ranghi): atteso «3d8 acid», mostrato «1d6 persistente acid + 3d8 acid»'),
    'spells/zPVJI8Jltt3ERkaU Boomerang Shot': eccezione('nel dato i ranghi 7 e 9 hanno un id di danno diverso dal base; il testo dice «increases to 9d10», come mostra l\'app', 'dal rango 7 (4 ranghi): atteso «7d10 bludgeoning + 9d10 bludgeoning», mostrato «9d10 bludgeoning»'),
};

export const SCARTI_PERSISTENTI: Record<string, Noto> = {
    'spells/nb7qD4UXemhQJrSd Spray of Salt': eccezione('fallimento critico: danno doppio, quindi il doppio dei dadi scritti nel testo per il fallimento', 'dal rango 2 (9 ranghi): tabella «4d4 persistente spirit», testo «2d4 persistente spirit»'),
};

/** Qui l'app ripete un errore dei dati di Foundry: il testo dell'incantesimo (e il manuale, dove controllato) dice altro */
export const SCARTI_POTENZIAMENTI: Record<string, Noto> = {
    'spells/NyxQAazFBdBAqZGX Elemental Annihilation Wave': difetto('i contundenti crescono di 3d6 ogni 2 ranghi, l\'app ne aggiunge 1d6', 'testo +3d6, +1d6; dati +1d6, +1d6'),
};

// ---- Punto 1: nomi e testi ----

export const SCARTI_NOMI: Record<string, Noto> = {};

const IN_LETTERE = 'il numero italiano è scritto in lettere, giusto';
const VOLUME = 'il cubo di 30 cm di lato si scrive «circa 28 L» o «cubo di 30 cm» (glossario), non «8 galloni»';

export const SCARTI_TESTI: Record<string, Noto> = {
    // Eccezioni: il testo italiano è giusto
    'feats/uMjczqcXuteoP7lf Claws of the Dragon': eccezione('l\'italiano spiega che l\'incantesimo Remaster ha sostituito Artigli di Drago, quindi non ne ripete dadi e resistenze', 'numeri: EN [1, 10, 15, 1d4, 1d6, 20, 5, 9] IT []'),
    'feats/2jd9qqXPPXKDxBBZ Dalang\'s Ally': eccezione('«a 360 gradi» rende un\'espressione inglese senza numero', 'numeri: EN [] IT [360]'),
    'feats/gbBUxaWSD4nA9X7d Craft Runewell': eccezione('«hundred miles» in lettere, 150 km giusto', 'numeri: EN [] IT [150000 m]'),
    'feats/sPCLWu1JdTFqKZVH Purify Element': eccezione(VOLUME, 'numeri: EN [32 L] IT []'),
    'spells/CxpFy4HJHf4ACbxF Putrefy Food and Drink': eccezione(VOLUME, 'numeri: EN [32 L] IT []'),
    'spells/EqdSKqr8Qj5TUhMR Approximate': eccezione(VOLUME, 'numeri: EN [27.5 L] IT []'),
    'spells/alzFVef99eoNmDVP Tenebrous Freedom': eccezione('la prova di Atletica è scritta come azione Lottare contro la CD degli incantesimi: stesso tiro', 'annotazioni: EN [Check athletics|against:spell] IT []'),
    'spells/pmP8HhXvvEKP3LqU Primal Herd': eccezione('«1 foot» è l\'attacco con la zampa a 1 azione, non una misura', 'numeri: EN [0.3 m] IT []'),
    'spells/yrZA4k2VAqEP8xx7 Repulsion': eccezione('l\'inglese ripete l\'area in testa alla descrizione, l\'italiano la dice una volta', 'numeri: EN [12 m] IT []'),
    'equipment/4CnzS57PB3Em02YN Fulu Compendium': eccezione('l\'inglese scrive due volte la stessa CD 25', 'numeri: EN [CD 25] IT []'),
    'equipment/8Rt9cf86G5Ve9Ent Magnetic Construction Set': eccezione('«un quarto di pollice» in lettere: 6 mm da glossario', 'numeri: EN [] IT [0.006 m]'),
    'equipment/XQ57G0xuxu3nSzcD Probing Cane': eccezione('«several feet long» reso con una misura indicativa, circa 1,5 m', 'numeri: EN [] IT [1.5 m]'),
    'backgrounds/n2JN5Kiu7tOCAHPr Market Runner': eccezione(IN_LETTERE, 'numeri: EN [30 anno] IT []'),
    'backgrounds/uF9nw15tK6b1bgre Ruby Phoenix Fanatic': eccezione(IN_LETTERE, 'numeri: EN [300 anno] IT []'),
    'backgrounds/7fONTw7ykwEKwZqJ Scarnetti-Connected': eccezione(IN_LETTERE, 'numeri: EN [17] IT []'),
    'backgrounds/oOdccGudZUqZZKpy Lived Through Hell': eccezione(IN_LETTERE, 'numeri: EN [10] IT []'),
    'heritages/Rz0hZM6CFvX5LnXg Pearl Dragonet': eccezione('l\'italiano riporta per esteso la reazione che l\'inglese incorpora con @Embed (una volta ogni 10 minuti)', 'numeri: EN [] IT [10 min]'),
};

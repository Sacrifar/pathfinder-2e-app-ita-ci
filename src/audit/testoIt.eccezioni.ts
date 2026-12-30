/**
 * Casi VOLUTI dell'audit testo-it: ogni voce ha il motivo. Qui va solo ciò che è giusto a schermo; un difetto, anche piccolo, va in
 * `testoIt.known.ts`. Le eccezioni di lingua condivise con il controllo nel browser stanno in `scripts/qa/lingua-whitelist.json`.
 * Le eccezioni legate a un elemento (`CASI`) devono servire almeno una volta in ogni corsa: una che non serve più rende rosso l'audit.
 */
import type { Regola } from './testoItLib';

/** [parola minuscola, motivo]: parole presenti solo nei testi inglesi dell'app che in italiano si scrivono così. */
const PAROLE: Array<[string, string]> = [
    ['muse', 'plurale italiano di «musa», anche come titolo «Muse» nella scheda del Bardo'],
    ['reset', 'prestito d\'uso in italiano («Reset giornaliero»)'],
    ['backup', 'prestito d\'uso in italiano'],
    ['export', 'prestito d\'uso in italiano («un export JSON»)'],
    ['home', 'prestito d\'uso in italiano per la pagina iniziale («Torna alla home»)'],
    ['juggernaut', 'prestito entrato in italiano, usato dai nomi italiani dei dati («Mutageno Juggernaut»)'],
    ['maelstrom', 'prestito entrato in italiano, nel nome italiano dello studio del Magus («Maelstrom Resurgente»)'],
];

/** [parola minuscola, motivo]: si scrive uguale in italiano; è un difetto solo quando è TUTTO il testo mostrato (un'etichetta grezza). */
const OMOGRAFE: Array<[string, string]> = [
    ['arcane', 'plurale femminile di «arcano»'],
    ['precise', 'plurale femminile di «preciso»'],
    ['imprecise', 'plurale femminile di «impreciso»'],
    ['vague', 'plurale femminile di «vago»'],
    ['moderate', 'plurale femminile di «moderato» («Biglie d\'Etere (Moderate)»)'],
    ['cause', 'plurale di «causa»'],
    ['dice', 'terza persona di «dire»'],
    ['data', 'participio di «dare»'],
    ['set', 'prestito entrato in italiano («un set di attrezzi»)'],
    ['test', 'prestito entrato in italiano'],
    ['medium', 'la parola italiana per chi parla con gli spiriti (pratica dell\'Animista, background Falso Medium)'],
    ['tap', '«tip tap», il ballo'],
    ['divine', 'plurale femminile di «divino» («Ali Divine», «le missioni divine»)'],
    ['medicine', 'plurale di «medicina» («Medicine Meravigliose»)'],
    ['multiple', 'plurale femminile di «multiplo» («Modifiche Multiple»)'],
    ['complete', 'plurale femminile di «completo»'],
    ['appropriate', 'plurale femminile di «appropriato» («le qualità soprannaturali appropriate», Sfruttare la Vulnerabilità)'],
    ['alternative', 'plurale femminile di «alternativo» («opzioni alternative», Orbe del Destino Contorto)'],
    ['designate', 'plurale femminile di «designato» («le creature designate», Portale Vorace)'],
    ['offensive', 'plurale femminile di «offensivo»'],
    ['concentrate', 'plurale femminile di «concentrato»'],
    ['prone', 'plurale femminile di «prono»'],
    ['color', 'forma tronca di «colore» («color rame»)'],
    ['compare', 'terza persona di «comparire»'],
    ['performance', 'prestito entrato in italiano («una performance»)'],
];

/** [nome inglese, motivo]: nomi dei dati con una resa italiana diversa che a schermo possono restare in inglese. */
const NOMI: Array<[string, string]> = [];

/** [ripetizione minuscola, motivo]: ripetizioni corrette in italiano. */
const DOPPIE: Array<[string, string]> = [
    ['man mano', 'locuzione italiana'],
    ['mano mano', 'locuzione italiana'],
    ['piano piano', 'locuzione italiana'],
    ['via via', 'locuzione italiana'],
    ['poco poco', 'locuzione italiana'],
    ['così così', 'locuzione italiana'],
    ['fa fa', '«quando lo fa fa un tiro»: due verbi di seguito, frase corretta'],
    ['per colpire per colpire', '«un tiro per colpire per Colpire il bersaglio»: nome della prova più il nome dell\'azione'],
];

const RICONOSCE = (che: string) => `glossa scritta a mano da chi ha tradotto: il nome inglese tra parentesi serve a riconoscere ${che} sui manuali`;

/**
 * Glosse «Italiano (English)» volute: [parte italiana, nome inglese, motivo]. Vale solo quella coppia, scritta così. Il criterio è del
 * coordinatore (2026-11-27: esenti quelle volute, per esempio per riconoscere una voce; le altre difetto basso) e le coppie qui sotto,
 * scelte dall'audit, sono confermate dal coordinatore. Restano scelte dell'audit quali glosse non sono volute (GRAVITA_DECISE) e quali
 * parentesi in inglese non sono glosse (la categoria «(martial)», una variante «(Gray Master)», una condizione «solo se: …»): quelle
 * restano difetti con la loro gravità.
 * Fuori da qui: il Bigino del GM ha il suo caso (CASI), Sfoglia i suoi.
 */
const GLOSSE_VOLUTE: Array<[italiano: string, inglese: string, motivo: string]> = [
    ['Astuzia Superiore', 'Outwit', RICONOSCE('il Vantaggio del Cacciatore')],
    ['Precisione', 'Precision', RICONOSCE('il Vantaggio del Cacciatore')],
    ['Raffica', 'Flurry', RICONOSCE('il Vantaggio del Cacciatore')],
    ['Giustiziere', 'Vindicator', RICONOSCE('il vantaggio e l\'archetipo')],
    ['Accelerato', 'Quickened', RICONOSCE('la condizione')],
    ['Avanzi', 'Stride', RICONOSCE('l\'azione')],
    ['Avanzare', 'Stride', RICONOSCE('l\'azione')],
    ['plasmare gli incantesimi', 'spellshaping', RICONOSCE('il termine di gioco')],
    ['Artigli di Drago', 'Dragon Claws', 'distingue il vecchio incantesimo dal talento «Artigli del Drago» (decisione dell\'utente 2026-12-08)'],
];

/** Gravità fissata da una decisione, che vale anche sulle righe già scritte. */
export const GRAVITA_DECISE: Array<{ dettaglio?: string; testo?: RegExp; gravita: 'alta' | 'media' | 'bassa'; motivo: string }> = [
    { dettaglio: 'XP', gravita: 'bassa', motivo: 'l\'app non tiene i punti esperienza (decisione dell\'utente): a schermo «XP» è testo inutile o non tradotto' },
    { testo: /Tiger Claw \(Taglio della Tigre\)/, gravita: 'bassa', motivo: 'glossa rovesciata (inglese seguito dall\'italiano): non voluta, quindi difetto basso' },
    { testo: /\((?:override|paragon|Dragon Shape)\)/, gravita: 'bassa', motivo: 'glossa non voluta (la parentesi ripete in inglese un\'etichetta italiana, senza servire a riconoscere una voce): difetto basso' },
];

/**
 * Parole corrette che il «dizionario di base» (i testi italiani del progetto) non contiene: parola in minuscolo → motivo (confermate dal
 * coordinatore). Criterio: un nome proprio di Golarion si ammette, come le parole italiane o latine; un nome comune inglese è un difetto.
 */
export const SCONOSCIUTE_AMMESSE: Readonly<Record<string, string>> = {
    ars: 'latino dentro un nome italiano: «Scuola dell\'Ars Grammatica»',
    protean: 'nome della wiki italiana: «Scuola della Forma Protean»',
    // le schede di Sfoglia sono pulsanti: i nomi italiani dei background portano con sé nomi propri e parole che i testi non usano altrove
    brighite: 'nome proprio di Golarion (seguace di Brigh): «Esiliato Brighite»',
    darkmoon: 'nome proprio di Golarion: «Kobold Amichevole di Darkmoon»',
    droskari: 'nome proprio di Golarion (di Droskar): «Discepolo Droskari»',
    goldhand: 'nome proprio di Golarion: «Trafficante d\'Armi Goldhand»',
    kartaji: 'nome proprio di Golarion: «Buongustaio Kartaji»',
    molthuni: 'aggettivo di un nome proprio di Golarion (Molthune): «Mercenario Molthuni»',
    nirmathi: 'aggettivo di un nome proprio di Golarion (Nirmathas): «Guerrigliero Nirmathi»',
    plaguestone: 'nome proprio di luogo: «Profugo (Caduta di Plaguestone)»',
    taldan: 'aggettivo di un nome proprio di Golarion (Taldor): «Intrigante Taldan»',
    tiffin: 'nome proprio: «Fattorino di Tiffin»',
    witchlight: 'nome proprio di Golarion: «Seguace di Witchlight»',
    embargo: 'parola italiana (di origine spagnola) che i testi del progetto non usano altrove',
    polis: 'parola italiana (la città-stato greca)',
    saloon: 'prestito d\'uso comune in italiano',
    dimenio: 'parola italiana (dal verbo «dimenarsi»): «Dimenio Illusorio», nome di riga approvato (proposte-nomi-fix 2a)',
    rannicchiarsi: 'verbo italiano: «Rannicchiarsi sotto l\'elmo», nome di riga approvato (proposte-nomi-fix 2a)',
    triggerbrand: 'nome della via del Pistolero lasciato in originale: «Via del Triggerbrand» (decisione utente 2026-11-30)',
};

/**
 * [pezzo di testo voluto che le regole leggerebbero come inglese, come si legge senza, motivo]: si sostituisce solo quel pezzo e il resto
 * del testo si giudica. Un'espressione regolare ha il flag `g`.
 */
export const FRASI: Array<[string | RegExp, string, string]> = [
    ['Sapienza (Lore)', 'Sapienza', 'it.ts affianca apposta il nome inglese dell\'abilità (situational.selector.lore-skill-check, customPackUi.lore)'],
    ['Game Master', 'GM', '«Game Master» si dice così anche in italiano'],
    ['Piercing di Spina d\'Argento', 'Gioiello di Spina d\'Argento', '«piercing» (il gioiello) si dice così in italiano: nome tradotto di Silverspine Stud'],
    ['Beginner Box', 'il set introduttivo', 'nome del prodotto Paizo'],
    ['Gatto a Nove Code', 'Frusta', 'nome italiano dell\'arma: «code» è il plurale di «coda», non l\'inglese «code»'],
    [/\bFor(?= [+\-−]?\d)|^For$/g, 'FOR', '«For» è l\'abbreviazione italiana di Forza («For +4», griglia del telefono)'],
    ['equip.', 'equipaggiamento.', 'abbreviazione italiana di «equipaggiamento»'],
    ['fall. critico', 'fallimento critico', 'abbreviazione italiana di «fallimento»'],
    // gli stessi usi sono falsi positivi in glossario-whitelist.json (che vale per file e chiave e che lo scanner a schermo non legge)
    [/\bstatus (?:quo|sociale)\b/gi, 'equilibrio', '«status quo» e «status sociale» sono italiano corretto (decisione del coordinatore)'],
    [/^Status$|(?<=[+\-−–]\d+(?:,\d+)?(?: m)? )Status(?= |$)|(?<=\()status(?=\))/g, 'bonus', 'il tipo di bonus da solo, come «Circostanza» o «Oggetto»: «status» è il termine italiano (lotto 3b)'],
    [/^Status(?= \((?:Grado )?\d)|(?<=\bincantesimo )Status\b/g, 'Guarire', 'l\'incantesimo Status, che nella wiki del Remaster resta «Status» (lotto 4 dei nomi): col grado accanto negli elenchi, o citato in un testo'],
    [/\bricchezza e status\b/gi, 'ricchezza', '«ricchezza e status» è italiano corretto: il rango sociale (decisione del coordinatore)'],
    [/Pathfinder Lost Omens(?: (?:[A-Z][\p{L}'’-]*,?|of|the))+/gu, 'il manuale', 'titolo di un manuale: non ha un\'edizione italiana'],
    [/(?:Pathfinder )?(?:Dark Archive|Impossible Magic|Second Edition|War of Immortals)/g, 'il manuale', 'titolo di un manuale o dell\'edizione: non ha un\'edizione italiana'],
    [/Pathfinder (?:Adventure: Prey for Death|Rage of Elements|#\d+: To Blot Out the Sun)|Advanced Player's Guide/g, 'il manuale', 'fonte di una scuola o di un racket: titolo di un manuale, non ha un\'edizione italiana'],
    ['Debilitazioni Severe', 'Debilitazioni', '«Severe» è il plurale di «severa», non l\'inglese «severe»: nome italiano di Vicious Debilitations (wiki del Remaster, lotto 3a)'],
    ['Coraggio di Hold', 'Coraggio', '«Hold» è un nome proprio nel nome della runa Baruiel'],
    ['Sun-, Runa Diacritica', 'Runa Diacritica', '«Sun-» è il nome proprio della runa diacritica (si scrive così anche in italiano)'],
    ['Compagno Paragon', 'Compagno', '«Paragon» resta così nel nome del beneficio dell\'Inventore (decisione utente 2026-11-30)'],
    ['Compagno costrutto (paragon)', 'Compagno costrutto', '«paragon», lo stadio del costrutto, resta così (decisione utente 2026-11-30)'],
    ['Medicina di Combattimento Paragon', 'Medicina di Combattimento', 'nome approvato dall\'utente il 2026-12-01: «Paragon» resta così nel nome del talento'],
    ['Frequentatore di Gold Falls', 'Frequentatore abituale', 'nome proprio di luogo, lasciato in originale (piano dei fix: «lo lascerei»)'],
    ...GLOSSE_VOLUTE.map(([italiano, inglese, motivo]): [string, string, string] => [`${italiano} (${inglese})`, italiano, motivo]),
];

export interface Caso {
    id: string;
    /** Componente React che disegna il testo; assente = qualunque. */
    componente?: string;
    /** L'elemento che porta il testo deve corrispondere a questo selettore CSS. */
    selettore?: string;
    /** Il testo deve corrispondere a questa espressione; «nome-dei-dati» = è per intero il nome di una voce dei dati. */
    testo?: RegExp | 'nome-dei-dati';
    regole: Regola[];
    motivo: string;
}

export const CASI: Caso[] = [
    {
        id: 'stampa-testo-utente-nazionalita', componente: 'Field', testo: /^Chelish$/, regole: ['inglese'],
        motivo: 'testo scritto dall\'utente nella biografia (campo nazionalità della scheda di prova della stampa): non è un testo dell\'app',
    },
    {
        id: 'fonte-manuale', testo: /^Fonte: /, regole: ['inglese', 'glossario'],
        motivo: 'titolo del manuale di provenienza: i manuali non hanno un\'edizione italiana; il glossario non vale per i titoli di prodotto (per esempio «Pathfinder Society Scenario #1-01: …», «Hellknight Hill»)',
    },
    {
        id: 'titolo-manuale-da-solo', testo: /^(Pathfinder )?(Player|GM|Monster) Core( 2)?$/, regole: ['inglese'],
        motivo: 'titolo di un manuale mostrato da solo come fonte: i manuali non hanno un\'edizione italiana',
    },
    {
        id: 'nome-originale-sfoglia', selettore: '[title="Nome originale"]', testo: 'nome-dei-dati', regole: ['inglese'],
        motivo: 'Sfoglia mostra apposta il nome originale sotto quello italiano (browse.originalName)',
    },
    {
        id: 'nome-originale-pagina', componente: 'BrowsePage', selettore: 'span.text-sm.text-muted, p.text-muted.mb-4', testo: 'nome-dei-dati', regole: ['inglese', 'sconosciuta', 'glossario'],
        motivo: 'BrowsePage mostra apposta il nome originale sotto quello italiano di stirpi, classi e background (anche «Ratfolk» sotto «Rattoide»: la regola del glossario non vale per il nome originale)',
    },
    {
        id: 'bigino-nome-tra-parentesi', componente: 'GMCheatSheetContent', selettore: '.gm-cheat-card-name', testo: /^[^()]+ \([A-Z][A-Za-z' -]+\)$/, regole: ['inglese', 'glossario'],
        motivo: 'il Bigino del GM intitola le abilità dei mostri «Italiano (English)» per ritrovare la capacità nello statblock (scelta scritta in GLOSSARIO-IT.md, «Nomi delle voci del glossario delle abilità dei mostri»): vale anche per le parentesi che le regole del glossario segnano, come «(Reactive Strike)» o «(Lifesense)». Il nome italiano è controllato in it.ts da glossarioVietati.test.ts',
    },
    {
        id: 'archivio-titolo-manuale', componente: 'GMCreatureBrowser', testo: /^(Pathfinder\b|Paizo Blog: )/, regole: ['inglese', 'piedi', 'glossario'],
        motivo: 'titoli dei manuali dell\'archivio creature (fonte e filtro per fonte), per esempio «Sixty Feet Under»; il glossario non vale per i titoli di prodotto («Pathfinder Society Quest #…», «Pathfinder #…: Hellknight Hill»)',
    },
    {
        id: 'sigla-di-modello', testo: /^[\p{L} ]*Highhelm Mark (I|II|III|IV|V)( \([\p{L} ]+\))?$/u, regole: ['inglese'],
        motivo: '«Mark II» è la sigla del modello del trapano, usata così anche in italiano',
    },
    {
        id: 'effetto-testo-originale', componente: 'EffectLibraryPicker', selettore: '.effect-library-description p[lang="en"]', regole: ['glossario', 'inglese'],
        motivo: 'il testo originale dell\'effetto, mostrato apposta in inglese sotto «Testo originale (inglese)» (decisione del coordinatore 2026-12-01): né il glossario italiano né la regola della lingua valgono lì',
    },
    {
        id: 'soprannome-tra-apostrofi', testo: /^'Collezionista' d'Arte$/, regole: ['glossario'],
        motivo: 'soprannome scritto tra apostrofi: non è un apostrofo al posto dell\'accento',
    },
    {
        id: 'nota-nome-di-prima', componente: 'FormerNameNote', testo: /^\(prima «[^»]+»\)$/, regole: ['glossario'],
        motivo: 'la nota dice apposta il nome italiano di prima («Spada da Lato (prima «Stocco»)»), che il glossario di oggi vieta: spiega perché la ricerca ha trovato la voce',
    },
];

export const ELENCHI_ECCEZIONI = { PAROLE, OMOGRAFE, NOMI, DOPPIE };
export const PAROLE_AMMESSE = new Set(PAROLE.map(([w]) => w));
export const PAROLE_OMOGRAFE = new Set(OMOGRAFE.map(([w]) => w));
export const NOMI_AMMESSI = new Set(NOMI.map(([w]) => w));
export const DOPPIE_AMMESSE = new Set(DOPPIE.map(([w]) => w));

/**
 * Atteso calcolato (docs/certificazione/oracolo.md). Tipi neutri dell'oracolo: nessun tipo dell'app.
 * L'ingresso sono le SCELTE del giocatore, mai valori calcolati.
 */

export const CARATTERISTICHE = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
export type Caratteristica = typeof CARATTERISTICHE[number];

/** 0 non addestrato, 1 addestrato, 2 esperto, 3 maestro, 4 leggendario */
export type Grado = 0 | 1 | 2 | 3 | 4;

/** Le classi con la tabella del manuale (classi.ts) */
export type Classe = 'rogue' | 'bard' | 'barbarian' | 'sorcerer';
/** Anche quelle senza: ciò che dipende dalla classe è «fuori dominio», il resto (aumenti, oggetti) si calcola lo stesso */
export type ClasseScelta = Classe | 'cleric' | 'fighter' | 'wizard' | 'ranger' | 'guardian' | 'swashbuckler' | 'gunslinger' | 'investigator';

export interface TalentoScelto {
    /** slug del nome inglese (`canny-acumen`) */
    slug: string;
    livello: number;
    /** valori delle scelte, per flag (`cannyAcumen` → `system.saves.fortitude.rank`) */
    scelte?: Record<string, string>;
}

/** Arma descritta coi dati grezzi (tabella del manuale o JSON di Foundry). Il pugno è già noto all'oracolo. */
export interface Arma {
    nome: string;
    /**
     * Tipo base dell'arma (`system.baseItem` del JSON: `sling` per la Whip-Tongue Sling, `macuahuitl` per la Clockwork
     * Macuahuitl). Senza, vale `nome`. Serve ai predicati `item:base:` e all'arma prediletta (correttivo 2 della #823, R6, R7).
     */
    base?: string;
    categoria: 'unarmed' | 'simple' | 'martial' | 'advanced';
    /** Facce del dado, zero per una base interamente fissa. */
    dado: number;
    fisso?: number;
    /** Danno del Colpo personalizzato su un'arma senza base, escluso dal conteggio dei dadi dell'arma. */
    extraASegno?: { tipo: string; fisso?: number; dadi?: number; facce?: number };
    tratti: string[];
    distanza?: boolean;
    potenza?: number;
    /** dadi in più della runa Poderosa (striking 1, greater 2, major 3) */
    colpo?: number;
    /** tipo del danno dell'arma (`slashing`), per le rune che chiedono un tipo (GM Core p. 236-239) */
    tipoDanno?: string;
    /** impugnata a due mani: con il tratto two-hand cambia il dado (PC p. 283) */
    dueMani?: boolean;
    /**
     * Rune di proprietà incise, nell'ordine dell'oggetto. `undefined` = l'oggetto non le dichiara (il pugno senza
     * fasce): l'oracolo non giudica i termini aggiunti.
     */
    rune?: RunaScelta[];
    /** effetti dell'oggetto che l'oracolo non sa leggere (arma specifica con regole proprie): le misure del Colpo non si giudicano */
    ignoto?: string;
    /** gruppo dell'arma (`sword`, `dart`…), per i predicati dei talenti sulle armi */
    gruppo?: string;
    /**
     * Il Colpo ha termini di danno che l'oracolo non conosce (danno extra personalizzato, precisione): l'adattatore lo segnala
     * con il motivo, e i termini aggiunti (`componente:<colpo>:*`) non si giudicano, perché la loro posizione è dell'app.
     */
    altriTermini?: string;
}

/** Una runa di proprietà: slug del file del JSON (`flaming-greater`) e, per energy-resistant, il tipo scelto */
export interface RunaScelta { slug: string; tipo?: string }

export interface Armatura {
    /** slug del file del JSON, se viene dai dati (serve per il metallo delle armature del Player Core) */
    slug?: string;
    /** una categoria fuori da queste (bardature: `light-barding`) arriva dai JSON con `ignoto` e la CA non si giudica */
    categoria: 'unarmored' | 'light' | 'medium' | 'heavy' | (string & {});
    bonus: number;
    limiteDes: number;
    /** penalità di prova del JSON, zero o negativa (`checkPenalty`) */
    penalitaProva: number;
    /** penalità di Velocità del JSON in piedi, zero o negativa (`speedPenalty`) */
    penalitaVelocita: number;
    /** Forza minima (modificatore) che toglie la penalità di prova e riduce quella di Velocità; `null` se non c'è */
    forza: number | null;
    tratti: string[];
    /** gruppo dell'armatura (`chain`, `plate`, `leather`…) */
    gruppo?: string;
    potenza?: number;
    /** runa resiliente: 1, 2 o 3 (GM Core p. 226) */
    resilienza?: number;
    rune?: RunaScelta[];
    /** effetti che l'oracolo non sa leggere (armatura specifica con regole proprie) */
    ignoto?: string;
}

export interface Scelte {
    classe: ClasseScelta;
    sottoclasse: string;
    livello: number;
    aumenti: {
        stirpe: Caratteristica[];
        background: Caratteristica[];
        /** aumento della classe: è la caratteristica chiave */
        classe: Caratteristica;
        liberi: Caratteristica[];
        /** livello (5, 10, 15, 20) → quattro aumenti */
        livelli: Record<number, Caratteristica[]>;
        /** difetti della stirpe, tolti prima degli aumenti; assente: nessuno (Umano) */
        difetti?: Caratteristica[];
    };
    /**
     * Stirpe, retaggio e background per slug del nome di file; assente: Umano, Tomb Born, col retaggio che non cambia misure.
     * `abilita`: quelle che le loro scelte addestrano (`scelte`: flag → valore di ogni casella).
     * `senzaMaschere`: le loro regole non modellate si ignorano, per il minimo che la scheda deve avere comunque.
     */
    origine?: { stirpe: string; retaggio: string; background: string; abilita: string[]; scelte: Record<string, string>; senzaMaschere?: true };
    /** abilità scelte liberamente al 1° (slug inglesi, Sapienze comprese: `undead-lore`) */
    abilitaIniziali: string[];
    /** abilità addestrate per l'aumento di Intelligenza, per livello */
    abilitaInt: Record<number, string[]>;
    /** livello → abilità che sale di un grado */
    aumentiAbilita: Record<number, string>;
    /** abilità scelte dalla sottoclasse (l'abilità a scelta del Mastermind) */
    abilitaSottoclasse: string[];
    /** gruppi d'arme a cui il Guerriero dà un grado suo, scelti fino a questo livello (`sword`) */
    gruppiArmi?: string[];
    /** divinità dell'Avenger o del Chierico (slug del nome di file del JSON: `shelyn`) e, se ne ha due, l'abilità scelta */
    divinita?: string;
    abilitaDivina?: string;
    /**
     * Santificazione del PG (Player Core, sacro o empio; `none` se non ne ha). Serve alle rune holy e unholy: con quella
     * opposta il PG è Indebolito 2 (GMC p. 238-239). Senza, le misure basate sulla Forza di chi impugna una di quelle armi
     * non si giudicano (correttivo 2 della #823, B1).
     */
    santificazione?: 'holy' | 'unholy' | 'none';
    talenti: TalentoScelto[];
    /** chiave del Colpo nella misura → arma; il pugno è `{ nome: 'fist' }` */
    colpi: Record<string, Arma>;
    /** Il personaggio è nell'area dell'Inno per questo round. */
    innoCoraggioso?: boolean;
    armatura?: Armatura;
}

export type Misure = Record<string, number>;

/** Esito di una chiave nel confronto (oracolo.md §1) */
export type Esito =
    | { tipo: 'giudicata'; valore: number; regola: string }
    | { tipo: 'mascherata'; motivo: string }
    | { tipo: 'fuori dominio'; motivo: string };

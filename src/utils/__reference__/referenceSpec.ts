/**
 * Tipi dei personaggi di riferimento (fase 5, docs/report-fix/analisi-fase5.md §1).
 *
 * Una `ReferenceSpec` descrive un PG-tipo di una classe con i soli dati che vengono dai manuali (Player Core ecc.):
 * passi di rango, PF per livello, caratteristica chiave, equipaggiamento per livello, scelte di classe che cambiano i numeri.
 * I valori attesi NON stanno qui: li calcola `oracle.ts` dalle regole e li controllano le àncore scritte a mano.
 * Questo file contiene solo tipi (nessun import dal motore), così l'oracolo resta indipendente.
 */

export type Ability = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

/** Grado di competenza: U non addestrato, T addestrato, E esperto, M maestro, L leggendario. */
export type Rank = 'U' | 'T' | 'E' | 'M' | 'L';

/** Passi di rango: `[livello da cui il grado vale, grado]`, copiati dalla tabella "<CLASSE> ADVANCEMENT" e dal testo dei privilegi. */
export type RankSteps = ReadonlyArray<readonly [level: number, rank: Rank]>;

export type ArmorCategory = 'unarmored' | 'light' | 'medium' | 'heavy';
export type WeaponCategory = 'simple' | 'martial' | 'advanced' | 'unarmed';

/** Armatura come nella tabella del manuale (Player Core, cap. 6 "Armor"), più le rune del PG-tipo. */
export interface ArmorGear {
    name: string;
    category: ArmorCategory;
    /** Bonus alla CA dell'armatura (colonna "AC Bonus") */
    acBonus: number;
    /** Tetto alla Destrezza (colonna "Dex Cap") */
    dexCap: number;
    /** Penalità alle prove di For/Des (colonna "Check Penalty"), negativa */
    checkPenalty: number;
    /** Valore di Forza (colonna "Strength"): è un MODIFICATORE di Forza */
    strengthMod: number;
    /** Runa di potenza dell'armatura (bonus oggetto alla CA) */
    potency: 0 | 1 | 2 | 3;
    /** Runa resiliente (bonus oggetto ai tiri salvezza) */
    resilient: 0 | 1 | 2 | 3;
    /**
     * Tratti dell'armatura che cambiano la penalità alle prove (colonna "Armor Traits"): Flexible = niente penalità ad
     * Acrobazia e Atletica; Noisy = la penalità si applica a Furtività anche con la Forza richiesta. Assenti = nessuno.
     */
    traits?: ReadonlyArray<'flexible' | 'noisy'>;
}

/** Arma come nella tabella del manuale (Player Core, cap. 6 "Weapons"), più le rune del PG-tipo. */
export interface WeaponGear {
    name: string;
    category: WeaponCategory;
    /** Gruppo d'arma ("sword", "bow"...) */
    group: string;
    /** Facce del dado di danno base (1dN) */
    die: number;
    /** `melee`: tiro per colpire con For e danno con For; `ranged`: tiro con Des, nessun bonus di For al danno */
    kind: 'melee' | 'ranged';
    /** Runa di potenza (bonus oggetto al tiro per colpire) */
    potency: 0 | 1 | 2 | 3;
    /** Dadi extra della runa colpitrice: 0 nessuna, 1 striking, 2 greater, 3 major */
    striking: 0 | 1 | 2 | 3;
    /**
     * Tratti che cambiano il danno a distanza (Player Core, "Ranged damage roll"): `thrown` = For piena al danno,
     * `propulsive` = metà For (arrotondata per difetto se positiva, intera se negativa). Senza tratti un'arma a distanza non somma For.
     */
    traits?: ReadonlyArray<'thrown' | 'propulsive'>;
    /**
     * Tratto Finesse (colonna "Traits" della tabella armi): su un'arma da mischia il tiro per colpire usa il migliore tra
     * For e Des (Player Core, "Finesse": "you can use your Dexterity modifier instead of your Strength modifier on attack rolls").
     */
    finesse?: boolean;
}

export interface GearStep {
    armor?: ArmorGear;
    weapon?: WeaponGear;
}

/** Numeri della scheda che una spec può fissare a mano (àncore) o dichiarare divergenti (`known`). */
export interface SheetNumbers {
    ac: number;
    hp: number;
    fortitude: number;
    reflex: number;
    will: number;
    perception: number;
    classDC: number;
    attack: number;
    /** Danno come "2d8+7" */
    damage: string;
    spellDC: number;
    spellAttack: number;
    /** Dadi di danno di precisione per livello: attacco furtivo del Ladro (Nd6) o finale dello Schermidore (precise strike) */
    precisionDice: number;
    /** Danno di precisione fisso dello Schermidore (Precise Strike su un Colpo che non è un finale) */
    precisionFlat: number;
    /** L5-6: facce del dado di precisione del Pistolero (Slinger's Precision con le armi da fuoco: d4, d6 dal 13°) */
    precisionDie: number;
}

/**
 * Campo confrontabile di una divergenza nota:
 * - chiave di `SheetNumbers` (`ac`, `hp`, `attack`, ...);
 * - `skill:<nome inglese>` (es. `skill:stealth`);
 * - `mod:<str|dex|con|int|wis|cha>` modificatore di caratteristica;
 * - `rank:<perception|fortitude|reflex|will|classDC|armor|weapon>` grado (valore 'U'|'T'|'E'|'M'|'L'),
 *   `rank:armor:<categoria>` e `rank:weapon:<categoria>` per i gradi per categoria;
 * - `spell:rank` / `spell:ability` grado e caratteristica degli incantesimi;
 * - `slots:<rango>` slot di quel rango mostrati dalla scheda (`character.spellcasting.spellSlots[rango].max`, scuola compresa),
 *   `baseSlots:<rango>` slot base di `calculateSpellSlots` (senza scuola), `cantrips` numero di trucchetti preparabili/conosciuti.
 */
export type KnownField = keyof SheetNumbers | `skill:${string}` | `mod:${Ability}` | `rank:${string}` | 'spell:rank' | 'spell:ability'
    | `slots:${number}` | `baseSlots:${number}` | 'cantrips'
    // L5-4: incantesimi del repertorio per rango (`repertoire:<rango>`, il tetto di SpellsPanel) e Punti Focus massimi
    | `repertoire:${number}` | 'focus'
    | 'font:rank' | 'font:slots' // L5-3: rango e numero degli slot della Fonte Divina
    // L5-7b: Psichico (psi cantrip e incantesimi concessi dalla mente cosciente, per rango) e Animista (apparizioni, slot e trucchetti da apparizione)
    | 'psiCantrips' | `granted:${number}` | 'apparitions' | `apparitionSlots:${number}` | 'apparitionCantrips';

/** Divergenza già nota tra scheda e regole: il test si aspetta il valore sbagliato `sheet` (ratchet) e rimanda al bug. */
export interface KnownDiff {
    level: number;
    field: KnownField;
    bug: string;
    /** Il valore (sbagliato) che la scheda mostra oggi */
    sheet: number | string;
}

/**
 * Tabella "<CLASSE> Spells per Day" del manuale (Player Core). I numeri si copiano dalla tabella stampata, mai da
 * classProgressions / spellSlotProgression / Foundry.
 */
export interface SpellTable {
    /** Colonna "Cantrips" */
    cantrips: number;
    /** Livello → slot per rango (indice 0 = 1° rango); il 10° rango (slot unico di Archwizard's Spellcraft & simili) è l'ultimo elemento a livello 19+ */
    perDay: Record<number, readonly number[]>;
    /**
     * Scuola/curriculum (Mago): per ogni rango da 1 a 9 una voce di curriculum extra in uno slot in più, più un trucchetto
     * di curriculum. Il 10° rango non ne riceve (Player Core, "Archwizard's Spellcraft": slot unico).
     */
    curriculum?: { slotsPerRank: number; cantrips: number };
    // L5-4: repertorio degli incantatori spontanei. Regola del manuale ("Each time you get a spell slot, you add a spell to your
    // spell repertoire of the same rank"): un incantesimo di repertorio per ogni slot di quel rango, quindi attesi = slot della tabella
    // (ranghi 1-9) + le voci extra qui sotto. La tabella non dà un "spells known" a parte: non si copia dalla formula del motore.
    repertoire?: {
        /** Incantesimi di repertorio in più oltre a uno per slot (rango → n): la musa del Bardo aggiunge un incantesimo di 1° rango */
        extraByRank?: Record<number, number>;
        /** Incantesimi di 10° rango nel repertorio dal livello in cui c'è lo slot di 10° (Magnum Opus, Bloodline Paragon, Oracular Clarity: due) */
        tenthRank?: number;
        /** Trucchetti oltre alla colonna "Cantrips" (Oracolo: il trucchetto concesso dal mistero si somma ai cinque a scelta) */
        extraCantrips?: number;
    };
    // L5-3: Fonte Divina del Chierico ("Divine Font"): slot extra al rango più alto (9° al massimo: lo slot di 10° rango non conta),
    // `[livello da cui vale, numero di slot]`: 4 al 1° livello, 5 al 5°, 6 al 15°. Stanno fuori da `perDay` (nel motore sono slot ristretti).
    divineFont?: ReadonlyArray<readonly [level: number, slots: number]>;
    // L5-7a: la classe non ha mai slot di 10° rango (Magus: la tabella "Spells per Day" si ferma al 9°, nessun privilegio concede il 10°)
    // L5-7b: la tabella non ha il 10° rango tra gli slot preparati (Animista: il 10° rango è solo uno slot da apparizione, Supreme Incarnation);
    // le righe a 19-20 hanno allora 9 voci e `perDay` non contiene il 10°
    noTenthRank?: boolean;
}

/** Slot e trucchetti attesi a un livello, scritti a mano (àncora). Rango → numero di slot (scuola compresa). */
export interface SpellAnchor {
    cantrips: number;
    slots: Record<number, number>;
    // L5-4: incantesimi di repertorio per rango (scritti a mano, non derivati) e Punti Focus massimi
    repertoire?: Record<number, number>;
    focus?: number;
    /** L5-3: slot della Fonte Divina scritti a mano (rango e numero) */
    divineFont?: { rank: number; slots: number };
    // L5-7b: Psichico (psi cantrip e incantesimi concessi per rango) e Animista (apparizioni sintonizzate, slot e trucchetti da apparizione), scritti a mano
    psiCantrips?: number;
    granted?: Record<number, number>;
    apparitions?: number;
    apparitionSlots?: Record<number, number>;
    apparitionCantrips?: number;
}

// L5-7b: Psichico, "Conscious Mind" (Dark Archive): una mente cosciente concede tre psi cantrip al 1° livello (due comuni + il "surface"),
// il "deeper" al 6° e il "deepest" al 10°, e un incantesimo per rango (1°-9°) non appena si può lanciare quel rango.
export interface ConsciousMindRule {
    /** Psi cantrip per livello: `[livello da cui vale, numero totale]` */
    psiCantrips: ReadonlyArray<readonly [level: number, count: number]>;
    /** Rango più alto per cui la mente concede un incantesimo (9: la lista si ferma al 9° rango) */
    grantedMaxRank: number;
}

// L5-7b: Animista, "Apparition Spellcasting" (War of Immortals): tabella "Animist Spells per Day", il numero DOPO il "+" è la parte da apparizione.
export interface ApparitionRule {
    /** Apparizioni sintonizzate: `[livello da cui vale, numero]` (2; 3 al 7° "Third Apparition"; 4 al 15° "Fourth Apparition") */
    count: ReadonlyArray<readonly [level: number, count: number]>;
    /** Livello → slot da apparizione per rango (indice 0 = 1° rango; il 10° rango è l'ultimo elemento a 19+, Supreme Incarnation) */
    slots: Record<number, readonly number[]>;
    /** Trucchetti da apparizione (numero dopo il "+" nella colonna "Cantrips"): `[livello da cui vale, numero]` */
    cantrips: ReadonlyArray<readonly [level: number, count: number]>;
    /** Grado delle abilità di Sapienza delle apparizioni (apparition skills): addestrato, esperto dall'8°, maestro dal 16° */
    loreRank: RankSteps;
}

export interface ReferenceSpec {
    id: string;
    /** Nome inglese della classe, risolto in id con `getClassIdByName` */
    className: string;
    /** Libro e sezione da cui vengono i passi di rango e i PF */
    source: string;
    /** Nome inglese dell'ascendenza (PG-tipo: Umano) */
    ancestry: string;
    /** Caratteristica chiave (modificatore di CD di classe) */
    key: Ability;
    /** PF dell'ascendenza e PF per livello della classe (senza Cos), dal manuale */
    ancestryHp: number;
    hpPerLevel: number;
    /**
     * Aumenti di caratteristica come li imposta la UI. Per l'ascendenza solo gli aumenti liberi del PG-tipo
     * (l'Umano ne ha due); `levelUp` a 5/10/15/20 (quattro per volta, tutti diversi).
     */
    boosts: {
        /** Aumenti fissi dell'ascendenza (es. Nano: Cos e Sag): li applica il motore dai dati, non la UI; l'oracolo li somma prima dei liberi */
        ancestryFixed?: Ability[];
        /** Difetti dell'ascendenza (-1, es. Nano: Car): li applica il motore dai dati, non la UI */
        ancestryFlaws?: Ability[];
        ancestry: Ability[];
        background: Ability[];
        class: Ability;
        free: Ability[];
        levelUp: Partial<Record<5 | 10 | 15 | 20, Ability[]>>;
    };
    ranks: {
        perception: RankSteps;
        fortitude: RankSteps;
        reflex: RankSteps;
        will: RankSteps;
        classDC: RankSteps;
        armor: Record<ArmorCategory, RankSteps>;
        weapon: Record<WeaponCategory, RankSteps>;
        /** Passi in più per gruppo d'arma (es. Guerriero: Padronanza con le armi), per categoria */
        weaponGroup?: Record<string, Partial<Record<WeaponCategory, RankSteps>>>;
        /** Incantatori: grado di attacco/CD degli incantesimi e caratteristica */
        spell?: RankSteps;
    };
    /** Caratteristica degli incantesimi (solo incantatori) */
    spellAbility?: Ability;
    /** Tabella degli slot per giorno e trucchetti (incantatori con tabella "Spells per Day") */
    spellTable?: SpellTable;
    /** Àncore a mano di slot e trucchetti (scuola compresa) per i livelli di prova */
    spellAnchors?: Record<number, SpellAnchor>;
    // L5-4: Punti Focus massimi senza talenti (la riserva parte da 1 con il primo incantesimo di focalizzazione della classe)
    focusPool?: number;
    // L5-7b: Punti Focus massimi che cambiano con il livello (`[livello da cui vale, punti]`, Psichico: 2 poi 3 al 5°; Animista: 1, 2 al 7°, 3 al 15°); se presente vince su `focusPool`
    focusSteps?: ReadonlyArray<readonly [level: number, points: number]>;
    // L5-7b: Psichico (mente cosciente) e Animista (apparizioni)
    consciousMind?: ConsciousMindRule;
    apparitions?: ApparitionRule;
    /** Specializzazione nelle armi (danno per grado): livello da cui vale e livello della versione maggiore */
    /** `apartType`: the bonus is damage of ANOTHER type than the weapon's (Spirit Striking: spirit): not in the Strike's formula, a value of its own (Player Core, «Damage Rolls»: per type) */
    specialization?: { from: number; greaterFrom: number; apartType?: string };
    // L5-8b: danno fisso in più delle armi con runa colpitrice (Runesmith, Runic Optimization 7° e Greater Runic Optimization 15°):
    // passi `[livello da cui vale, [striking, greater striking, major striking]]`; senza runa colpitrice vale 0
    strikingDamage?: ReadonlyArray<readonly [level: number, perStriking: readonly [number, number, number]]>;
    /** Ladro, racket Thief: sulle armi da mischia con Finezza si somma la Des ai danni al posto della For (Player Core, Rogue's Racket) */
    thiefDexDamage?: boolean;
    /** Danno di precisione per livello dalla tabella del manuale: passi `[livello da cui vale, valore]` (dadi, ed eventuale danno fisso) */
    // L5-6: `die` = facce del dado di precisione, se non è il d6 dell'attacco furtivo (Slinger's Precision del Pistolero)
    precision?: { dice: ReadonlyArray<readonly [level: number, value: number]>; flat?: ReadonlyArray<readonly [level: number, value: number]>; die?: ReadonlyArray<readonly [level: number, value: number]> };
    skills: {
        /** Abilità addestrate al livello 1 (classe, scelta di classe, abilità extra), nomi inglesi */
        trained: string[];
        /** Aumenti di abilità: livello → abilità */
        increases: Record<number, string>;
        /** Come la UI imposta il livello 1 */
        classChoice?: string;
        manualTraining: string[];
        /**
         * Abilità addestrate dagli aumenti di Intelligenza ai livelli 5/10/15/20 (un'abilità per ogni punto di modificatore
         * guadagnato in quel livello; una metà di aumento non ne dà): livello → abilità. Diventano addestrate da quel livello.
         */
        intBonus?: Record<number, string[]>;
        // L5-7a: aumenti di abilità in più oltre a quello del livello (Taumaturgo: Thaumaturgic Expertise 9° e Mastery 17°, solo Arcano/Natura/
        // Occultismo/Religione): livello → abilità. Si sommano a `increases` dello stesso livello (uno dopo l'altro).
        extraIncreases?: Record<number, string>;
    };
    /** Campi di `Character` che impostano le scelte di classe che cambiano i numeri (es. `fighterWeaponGroup`) */
    classChoices?: Record<string, unknown>;
    /** Equipaggiamento per livello: vale la voce con la chiave più alta ≤ livello */
    gear: Record<number, GearStep>;
    /** Àncore scritte a mano (con la derivazione) per i livelli di prova */
    anchors: Record<number, Partial<SheetNumbers>>;
    /** Àncore delle abilità (nome inglese → modificatore), scritte a mano */
    skillAnchors?: Record<number, Record<string, number>>;
    known?: KnownDiff[];
    /** Passaggio extra prima del ricalcolo (incantatori: inizializzazione degli slot, scelte della scuola...) */
    prepare?: (character: import('../../types').Character, level: number) => import('../../types').Character;
}

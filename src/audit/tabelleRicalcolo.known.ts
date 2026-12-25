/**
 * Elenchi noti degli audit «tabelle scritte a mano» (tabelleMano.audit.test.ts) e «ordine del ricalcolo» (ordineRicalcolo.audit.test.ts).
 * I difetti aperti hanno il motivo «da correggere (alta|media|bassa): …» e il numero di casi in KNOWN_CASES (confronto `!==`).
 */

const SEGNAPOSTO = '`price: 0` è un segnaposto dichiarato in weaponMaterials.ts (prezzo per le armi assente dal GM Core), usato anche per armature e scudi';
const NON_OFFERTA = 'voce non più offerta (`unsupported`), tenuta per le schede salvate: nel catalogo non c’è la runa';
const PER_ENERGIA = 'eccezione: l’app divide per tipo di energia la runa unica del catalogo «Energy-Resistant» (con quella si confrontano livello e prezzo, non il nome)';
const USO_ANOMALO = 'il file Foundry ha `usage: held-in-one-hand`, ma è la runa: la descrizione parla';
const DEL_PUGNALE = { tabella: 'armi', motivo: `${USO_ANOMALO} del pugnale del clan che la porta` } as const;
const DELL_ARMA = { tabella: 'armi', motivo: `${USO_ANOMALO} dell’arma che la porta` } as const;
const DELL_ARMATURA = { tabella: 'armature', motivo: `${USO_ANOMALO} dell’armatura che la porta` } as const;

/** id del materiale offerto senza un prezzo -> perché non ce l'ha */
export const MATERIALI_SENZA_PREZZO: Readonly<Record<string, string>> = {
    keepStone: SEGNAPOSTO, peachwood: SEGNAPOSTO, siccatite: SEGNAPOSTO, sisterstone: SEGNAPOSTO, sovereignSteel: SEGNAPOSTO, throneglass: SEGNAPOSTO,
};

/** id del materiale che «Compra» applica senza farlo pagare, insieme a una runa (oggi nessuno: «Compra» è spento) */
export const MATERIALI_GRATIS: Readonly<Record<string, string>> = {};

/** `<base nella tabella> / <base nel catalogo>` (oggi nessuna: le basi delle tabelle sono quelle del catalogo, T25) */
export const RUNE_BASI_DIVERSE: Readonly<Record<string, string>> = {};

/** `tabella|id: <campo> <app>, catalogo <vero>` per ogni runa offerta con livello o prezzo diverso dal catalogo (oggi nessuna) */
export const RUNE_NUMERI_DIVERSI: Readonly<Record<string, string>> = {};

/** `tabella|id` di una runa offerta il cui oggetto del catalogo non ha un prezzo -> perché (la riga scrive 0, il livello si confronta lo stesso) */
export const RUNE_SENZA_PREZZO: Readonly<Record<string, string>> = {
    'armature|forgefathersSeal': 'artefatto (GM Core): non ha un prezzo, lo assegna il GM',
};

/**
 * `tabella|id` OFFERTA senza una runa del catalogo con lo stesso nome inglese -> «eccezione: …» col motivo, oppure il difetto
 * «da correggere (gravità): …» (con la riga in KNOWN_CASES). Una runa offerta che non sta qui è rossa
 */
export const RUNE_OFFERTE_SENZA_CATALOGO: Readonly<Record<string, string>> = {
    'armature|acidResistant': PER_ENERGIA,
    'armature|coldResistant': PER_ENERGIA,
    'armature|electricityResistant': PER_ENERGIA,
    'armature|fireResistant': PER_ENERGIA,
    'armature|greaterAcidResistant': PER_ENERGIA,
    'armature|greaterColdResistant': PER_ENERGIA,
    'armature|greaterElectricityResistant': PER_ENERGIA,
    'armature|greaterFireResistant': PER_ENERGIA,
};

/**
 * nome inglese di una runa delle tabelle trovata nel catalogo solo per nome, cioè in un file senza `usage: etched-onto…` -> su che
 * cosa si incide (letto dalla descrizione del file, non dalle tabelle: contro le tabelle si controlla) e perché vale
 */
export const RUNE_TROVATE_PER_NOME: Readonly<Record<string, { tabella: 'armi' | 'armature'; motivo: string }>> = {
    'Bloodbane': DEL_PUGNALE, 'Bloodbane (Greater)': DEL_PUGNALE, 'Kin-Warding': DEL_PUGNALE,
    'Rock-Braced': DELL_ARMATURA, 'Serrating': DELL_ARMA, 'Sinister Knight': DELL_ARMATURA,
};

/** `tabella|id` NON offerta e senza una runa del catalogo con lo stesso nome inglese -> perché */
export const RUNE_SENZA_CATALOGO: Readonly<Record<string, string>> = {
    'armature|glamered': NON_OFFERTA,
    'armi|anarchic': NON_OFFERTA,
    'armi|annihilating': NON_OFFERTA,
    'armi|axiomatic': NON_OFFERTA,
    'armi|corrosiveBurst': NON_OFFERTA,
    'armi|dispatching': NON_OFFERTA,
    'armi|flamingBurst': NON_OFFERTA,
    'armi|icyBurst': NON_OFFERTA,
    'armi|impact': NON_OFFERTA,
    'armi|ominous': NON_OFFERTA,
    'armi|seeking': NON_OFFERTA,
    'armi|shockingBurst': NON_OFFERTA,
    'armi|terror': NON_OFFERTA,
    'armi|throwing': NON_OFFERTA,
    'armi|transformative': NON_OFFERTA,
    'armi|vorpalGreater': NON_OFFERTA,
    'scudi|arrowCatching': NON_OFFERTA,
    'scudi|arrowDeflecting': NON_OFFERTA,
    'scudi|bashing': NON_OFFERTA,
    'scudi|defending': NON_OFFERTA,
    'scudi|dragonhide': NON_OFFERTA,
    'scudi|energyAbsorption': NON_OFFERTA,
    'scudi|guardian': NON_OFFERTA,
    'scudi|invulnerable': NON_OFFERTA,
    'scudi|livingShield': NON_OFFERTA,
    'scudi|reflecting': NON_OFFERTA,
    'scudi|shieldOther': NON_OFFERTA,
    'scudi|spellguard': NON_OFFERTA,
};

/** `<dove>, forma <quale> [con Animal Fleetness], <movimento>` in cui la finestra del Mutaforma non scrive la Velocità della scheda */
export const VELOCITA_DIVERSE: Readonly<Record<string, string>> = {};

/** nome dell'oggetto per cui un ricalcolo non basta (oggi nessuno: A20 è corretto) */
export const RICALCOLO_NOTI: Readonly<Record<string, string>> = {};

const SCELTA = 'legge un valore scritto da una scelta del personaggio (flag di Foundry), non una statistica calcolata: il suo cambio non è provato qui';

const PATRONO = 'legge l’abilità del patrono della Strega, una scelta e non una statistica calcolata: il bonus a quell’abilità e il cambio di patrono sono provati in src/utils/lostItemBonuses.test.ts';

/** oggetto che legge una statistica che non è una Velocità -> perché il CAMBIO di quel valore non è provato qui (primo e secondo ricalcolo sì) */
export const LETTURE_SENZA_VELOCITA: Readonly<Record<string, string>> = {
    'Backfire Mantle': 'legge `{actor|signature}`, l’identificativo del personaggio in Foundry: non è una statistica',
    'Backfire Mantle (Greater)': 'legge `{actor|signature}`, l’identificativo del personaggio in Foundry: non è una statistica',
    'Crown of Witchcraft': PATRONO,
    'Crown of Witchcraft (Greater)': PATRONO,
    'Hexing Jar': PATRONO,
    'Pact of the Herald and Host': SCELTA,
};

/** Il numero di casi di ogni riga dei difetti aperti (finestre per i materiali, voci di tabella per le rune, tipi per le Velocità) */
export const KNOWN_CASES: Readonly<Record<string, number>> = {};

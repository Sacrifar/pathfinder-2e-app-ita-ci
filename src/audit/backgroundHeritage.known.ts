/**
 * Known findings of the background / heritage audit (backgroundHeritage.audit.test.ts), grouped by cause with the proposed severity,
 * and the intended cases with their reason. Ratchet in both directions: a finding that is not here turns the audit red, and so does a
 * key that is no longer found (fixed: remove its line). Report: docs/report/audit-background-eredita.md.
 */
export interface KnownBug { id: string; severity: 'alta' | 'media' | 'bassa'; title: string; keys: string[] }
export interface KnownException { reason: string; keys: string[] }

/**
 * How many cases a listed key has, for the keys with more than one (every other listed key, bug or exception, has exactly one).
 * Compared with `!==`: one case more is a new defect under a known row, one case less asks to update the number.
 * A case is a distinct state of the sheet, box, option, rule, sentence, occurrence or differing feat (backgroundHeritageChecks.ts).
 */
export const KNOWN_CASES: Record<string, number> = {
    // «the» appears in more than one proper name or title (see the exception with the same keys)
    'background:heroic-ancestry:italiano:descrizione-con-inglese:the': 2,
    'background:local-savior:italiano:descrizione-con-inglese:the': 3,
    'background:shadow-war-survivor:italiano:descrizione-con-inglese:the': 2,
};

const lines = (block: string) => block.split('\n').map(l => l.trim()).filter(Boolean);

export const KNOWN_BUGS: KnownBug[] = [];

export const EXCEPTIONS: KnownException[] = [
    {
        reason: 'Iniziativa legata a una statistica senza altre condizioni (Ant Kholo e Kanchil con Inganno, Escaped from Time con Occultismo): dal 2026-12-12 (80c9049ad, 6647b5d24) è un bonus sempre attivo sul selettore `initiative-<statistica>` e non più una spunta; l’audit legge l’iniziativa solo con Percezione, dove il bonus non deve esserci. Provato su scheda ricalcolata con quella statistica in utils/initiativeStatistic.test.ts',
        keys: ['background:escaped-from-time:regola:FlatModifier(initiative)', 'heritage:ant-kholo:regola:FlatModifier(initiative)', 'heritage:kanchil:regola:FlatModifier(initiative)'],
    },
    {
        reason: 'Armi che l’app scrive uguali in italiano (equipment.it.json): casella dell’arma di Studente di Tiro con l’Arco (lotto 2S)',
        keys: ['Bola', 'Boomerang', 'Chakram', 'Chakri', 'Daikyu', 'Flingflenser', 'Gakgung', 'Jezail', 'Kestros', 'Mikazuki', 'Shuriken', 'Sukgung']
            .map(n => `background:student-of-archery:italiano:voce-inglese:background-weapon:${n}`),
    },
    {
        reason: '«Leader» uguale nelle due lingue: nome approvato dall’utente per il tratto di persona di Curtain Call (lotto 2S)',
        keys: ['always-chosen-last', 'amateur-director', 'art-tutor', 'bully-or-baiter', 'sideshow-scion', 'supportive-sponsor', 'town-troublemaker', 'wandering-libertine']
            .map(s => `background:${s}:italiano:voce-inglese:background-persona:Leader`),
    },
    {
        reason: 'Once Possessed: «You are trained in the Intimidation skill and a special Lore skill focused on all fiends […] This Fiend Lore skill…», una sola Sapienza fissa senza alternativa; la scheda dà Fiend Lore (backgroundTextLores.test.ts). La frase «a special Lore skill» non lascia scelta al giocatore (lotto 2S)',
        keys: ['background:once-possessed:concesso:conoscenza-a-scelta-senza-casella'],
    },
    {
        reason: 'Aria trattenuta («You can hold your breath underwater for 10 minutes», 100 round): la scheda non ha un contatore del respiro per nessun personaggio; i 10 minuti sono nel testo dell’eredità, che la scheda mostra (lotto 1I-a)',
        keys: ['heritage:swimming-animal:regola:ActiveEffectLike(flags.system.remainingAir.rounds)'],
    },
    {
        reason: 'Season of Ghosts: le modifiche della variante sono facoltative («You can add one of the following two adjustments to any background»; «Typical: […] don’t change your background’s skill feat»), quindi senza scelta il talento del background c’è (voluto: rilievo B3 della revisione #319, docs/report/fix-qa-e1-2.md; originChoiceVariants.test.ts)',
        keys: lines(`
            close-ties:senza-scelta:GrantItem(Specialty Crafting)
            folklore-enthusiast:senza-scelta:GrantItem(Oddity Identification)
            northridge-scholar:senza-scelta:GrantItem(Additional Lore)
            outskirt-dweller:senza-scelta:GrantItem(Terrain Expertise)
            southbank-traditionalist:senza-scelta:GrantItem(Hobnobber)
            willowshore-urchin:senza-scelta:GrantItem(Charming Liar)`).map(k => `background:${k}@senza-scelte/scheda`),
    },
    {
        reason: 'Nano dell’Incudine: «you can pick two different specialties instead of one», due copie di Fabbricazione Specializzata per testo',
        keys: ['heritage:anvil-dwarf:concesso:volte-2:specialty-crafting'],
    },
    {
        reason: '«the» dentro nomi propri e titoli di libri lasciati in inglese nella descrizione italiana (Rise of the Runelords, Free Captains of the Shackles, the Puddles, the Worldwound…): letti uno per uno',
        keys: lines(`
            child-of-the-puddles
            ex-mendevian-crusader
            heroic-ancestry
            local-savior
            newcomer
            shadow-war-survivor`).map(s => `background:${s}:italiano:descrizione-con-inglese:the`),
    },
    {
        reason: 'La Velocità di terra fissata dall’eredità (20 piedi) è già quella che la stirpe Animale Risvegliato mostra sulla scheda senza eredità: toglierla non cambia niente (verificato sulla scheda)',
        keys: ['climbing-animal', 'flying-animal'].map(s => `heritage:${s}:regola:BaseSpeed(land)`),
    },
    {
        reason: 'Ogni classe è già addestrata nelle armi semplici al 1° livello (dato delle classi): la regola non può cambiare niente',
        keys: ['heritage:warrior-android:regola:ActiveEffectLike(system.proficiencies.attacks.simple.rank)'],
    },
    {
        reason: 'Trucchetto a scelta gestito dal registro degli incantesimi innati (innateSpellSources): la casella c’è e il trucchetto arriva (verificato sulla scheda)',
        keys: ['heritage:born-of-elements:regola:ChoiceSet(cantrip)'],
    },
    {
        reason: 'Nome proprio o parola di Golarion uguale nelle due lingue',
        keys: ['aiuvarin', 'ardande', 'athamasi', 'dhampir', 'dromaar', 'fadrim', 'lethoci', 'naari', 'oread', 'suli', 'talos', 'trogloshi', 'xyloshi']
            .map(s => `heritage:${s}:italiano:nome-uguale-all-inglese`),
    },
    {
        reason: 'Nome ufficiale italiano uguale all’inglese (tabella della wiki del Remaster, lotto 3a dei nomi, decisione dell’utente)',
        keys: ['heritage:changeling:italiano:nome-uguale-all-inglese', 'heritage:nephilim:italiano:nome-uguale-all-inglese'],
    },
    {
        reason: 'Parola italiana identica all’inglese (Detective, Curandero)',
        keys: ['background:curandero:italiano:nome-uguale-all-inglese', 'background:detective:italiano:nome-uguale-all-inglese'],
    },
    {
        reason: 'Nomi di casati di Brevoy (nomi propri)',
        keys: ['Garess', 'Lebeda', 'Lodovka', 'Medvyed', 'Orlovsky', 'Surtova'].map(n => `background:brevic-noble:italiano:voce-inglese:background-lineage:${n}`),
    },
    {
        reason: 'Nomi dei draghi di Sangue di Drago: «Magma» è italiano, «Requiem» e «Vorpal» restano (QA E1)',
        keys: ['Magma', 'Requiem', 'Vorpal'].map(n => `heritage:dragonblood:italiano:voce-inglese:heritage-dragonblood:${n}`),
    },
    {
        reason: 'Aura solo per gli alleati: sta nel catalogo delle offerte (data/allyBuffCatalog.ts), sulla propria scheda non fa nulla',
        keys: ['heritage:hopeful-athamaru:regola:Aura'],
    },
    {
        reason: 'Trucchetto a scelta gestito dal registro degli incantesimi innati (innateSpellSources), non dalla regola',
        keys: ['heritage:makari-lizardfolk:regola:ChoiceSet(cantrip)'],
    },
    {
        reason: 'Lingue in più legate al talento Multilingue, che la scheda di prova non ha',
        keys: ['heritage:nomadic-halfling:regola:ActiveEffectLike(flags.system.multilingualTaken)', 'heritage:nomadic-halfling:regola:ActiveEffectLike(system.build.languages.max)#2'],
    },
];

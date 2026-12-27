/**
 * I GRUPPI delle occorrenze che non hanno un effetto verificato (esito 'niente', 'atteso-assente', 'senza-possessore'). Ogni occorrenza va nel PRIMO
 * gruppo che la prende. Tre specie, contate separate:
 *  - 'difetto'        : controllato a mano (o con il valore atteso): la scheda non fa cio' che la regola chiede;
 *  - 'eccezione'      : la regola non deve fare niente su una scheda da tavolo, con il motivo. Un gruppo-eccezione non puo' contenere una forma di
 *                       regola che altrove ha un effetto (lo controlla l'audit);
 *  - 'non-verificato' : l'audit non sa osservarla (puo' applicarla codice dedicato che non legge la regola, o non applicarla affatto).
 * I conteggi stanno in KNOWN_CASES (k16Occorrenze.known.ts): cambiare di numero in un senso o nell'altro e' rosso.
 */
export type GroupKind = 'difetto' | 'eccezione' | 'non-verificato';
export type Severity = 'alta' | 'media' | 'bassa';

export interface Row {
    id: string;
    category: string;
    form: string;
    outcome: string;
    /** La regola ha un predicato */
    predicate: boolean;
    /** Il valore atteso c'e' anche sul PG senza la scelta (createCounterProof): non dimostra niente */
    vacuous?: boolean;
}

/** L'unica definizione di «verificata»: un effetto visto, o un valore atteso che non c'e' anche senza la scelta */
export const isVerified = (row: Row) => (row.outcome === 'effetto' || row.outcome === 'atteso') && !row.vacuous;

/**
 * Le non verificate in due secchi:
 *  - 'non-osservabile'        : nessun possessore, oppure la regola ha un predicato e non cambia niente (si guarda solo se il predicato ESISTE);
 *  - 'niente-da-classificare' : il possessore c'e', la regola non ha predicato e niente la dimostra (non cambia niente, oppure il valore atteso
 *                               c'e' anche senza la scelta): sono le righe da guardare.
 */
export const UNVERIFIED_KINDS = ['non-osservabile', 'niente-da-classificare'] as const;
export const unverifiedKind = (row: Row): typeof UNVERIFIED_KINDS[number] =>
    row.outcome === 'senza-possessore' || row.predicate ? 'non-osservabile' : 'niente-da-classificare';

export interface Group {
    id: string;
    kind: GroupKind;
    severity?: Severity;
    reason: string;
    match: (row: Row) => boolean;
}

/** Occorrenze precise: «categoria:fonte#indice» (la chiave della regola e' in coda all'id e non serve) */
const exactly = (...ids: string[]) => (row: Row) => ids.some(id => row.id.startsWith(`${id}:`));
const outcomeIs = (outcome: string, match: (row: Row) => boolean) => (row: Row) => row.outcome === outcome && match(row);
const form = (category: string, pattern: RegExp) => (row: Row) =>
    row.category === category && (row.outcome === 'niente' || row.outcome === 'atteso-assente') && pattern.test(row.form);

const defect = (id: string, severity: Severity, reason: string, match: Group['match']): Group => ({ id, kind: 'difetto', severity, reason, match });
const exception = (id: string, reason: string, match: Group['match']): Group => ({ id, kind: 'eccezione', reason, match });
const unverified = (id: string, reason: string, match: Group['match']): Group => ({ id, kind: 'non-verificato', reason, match });

const absent = (...ids: string[]) => outcomeIs('atteso-assente', exactly(...ids));

export const GROUPS: Group[] = [
    // --- concessioni che il testo del privilegio da' senza condizioni e che la scheda non ha (ne' tra i talenti ne' tra le azioni, con nessuna scelta di classe)
    defect('concessione:breath-control', 'bassa', 'Lizardfolk (Aquatic Adaptation): il talento Controllo del Respiro non compare', absent('ancestry-features:lizardfolk/Aquatic Adaptation#0')),
    // Decisione del coordinatore (revisione di #342): gestite solo da un modale = difetto basso
    defect('concessione:energized-spark', 'bassa', 'Esemplare (epiteti di dominio): il talento Energized Spark non compare tra i talenti; il suo effetto lo gestiscono utils/exemplarSpark.ts (getEnergizedSparkTraits) e il modale', absent('class-features:Born of the Bones of the Earth#1', 'class-features:Dancer in the Seasons#1', 'class-features:Of Verse Unbroken#1', 'class-features:Plunderer of the Hive\'s Riches#1', 'class-features:Restless as the Tide#1', 'class-features:Trespasser In Death\'s Realm#1', 'class-features:Whose Cry is Thunder#1')),
    exception('concessione-condizionata-dalla-divinita', 'Deadly Simplicity solo se l\'arma preferita della divinita\' lo permette: il PG di prova non ha una divinita\'', absent('class-features:First Doctrine (Warpriest)#3', 'class-features:Vindicator#7')),
    exception('famiglio-della-strega', 'il talento Pet e\' il modo Foundry di dare il famiglio: l\'app lo gestisce nella scheda Compagni', absent('class-features:Familiar (Witch)#1')),
    exception('lanciare-un-incantesimo', '«Cast a Spell» e\' l\'attivita\' generica degli incantatori: la scheda ha il pannello Incantesimi', absent('class-features:Wizard Spellcasting#0')),

    unverified('valore-atteso-anche-senza-la-scelta', 'valore atteso presente anche senza la scelta: o l\'app lo da\' qualunque sia la scelta, o il PG di prova lo ha gia\' per altro; non dimostra niente su questa regola', row => !!row.vacuous),

    unverified('senza-possessore:privilegi-di-classe', 'nessuna scelta di classe raggiunta dall\'audit da\' il privilegio (ikon, vocazioni mitiche, deviazioni, rune, filoni...: scelte salvate in campi propri)', outcomeIs('senza-possessore', row => row.category === 'class-features')),
    unverified('senza-possessore:ancestry-features', 'nessuna stirpe elenca il privilegio e nessun talento lo concede', outcomeIs('senza-possessore', row => row.category === 'ancestry-features')),

    // --- forme di battaglia: data/battleForms non legge queste chiavi (o l'elemento letto non cambia la vista)
    exception('forma:regola-spenta-dalle-errata', 'Daemon Form, Meladaemon: il testo non dà danni spirituali, le errata azzerano il dado di Foundry senza toglierlo', exactly('battleForms:Daemon Form#9')),
    exception('forma:aure-e-azioni-come-testo','decisione scritta in utils/battleFormView: aure e azioni concesse si leggono nel testo della forma', form('battleForms', /^(Aura|GrantItem)\|/)),
    unverified('forma:promemoria-nel-testo', 'Note: promemoria sui Colpi; la scheda Forma mostra il testo dell\'effetto, non il promemoria accanto al Colpo', form('battleForms', /^Note\|/)),
    unverified('forma:altre-regole-senza-effetto', 'soffio del drago (alterazioni di testo e danno), opzioni senza un lettore nella forma', row => row.category === 'battleForms' && row.outcome === 'niente'),

    // --- ancestry-features, controllate una per una sulla scheda

    // Dopo i difetti: un valore atteso assente che nessun gruppo precedente nomina non e' ancora controllato a mano
    unverified('valore-atteso-assente-da-classificare', 'valore atteso assente non ancora controllato a mano', row => row.outcome === 'atteso-assente'),

    // --- privilegi di classe e il resto delle stirpi: per forma
    exception('testo-aggiunto-alla-descrizione', 'ItemAlteration «description»: aggiunge un paragrafo alla scheda dell\'elemento in Foundry; non e\' un numero ne\' una riga della scheda', row => row.outcome === 'niente' && /^ItemAlteration\|.* description$/.test(row.form)),
    exception('etichette-interne', 'ItemAlteration «other-tags»: etichette che servono solo ai predicati di altre regole', row => row.outcome === 'niente' && /^ItemAlteration\|.* other-tags$/.test(row.form)),
    exception('solo-tavolo-virtuale', 'TokenLight: luce del segnalino sulla mappa', row => row.outcome === 'niente' && /^TokenLight\|/.test(row.form)),
    exception('dati-interni-di-foundry', 'ActiveEffectLike su `flags.*`: dati che altre regole Foundry leggono; non cambiano la scheda da soli', row => row.outcome === 'niente' && /^ActiveEffectLike\|flags\./.test(row.form)),
    unverified('scelte', 'ChoiceSet: le scelte le offrono selettori dedicati dell\'app, che non leggono la regola', row => row.outcome === 'niente' && /^ChoiceSet\|/.test(row.form)),
    unverified('concessioni-non-controllabili', 'GrantItem da una scelta, di privilegi annidati, di equipaggiamento o condizionate', row => row.outcome === 'niente' && /^GrantItem\|/.test(row.form)),
    unverified('opzioni-di-tiro', 'RollOption: opzioni che servono ai predicati; un interruttore dell\'app puo\' avere un altro nome', row => row.outcome === 'niente' && /^RollOption\|/.test(row.form)),
    unverified('gradi-e-statistiche', 'ActiveEffectLike su statistiche che il controllo del valore atteso non legge (alias, gradi scelti, risorse)', row => row.outcome === 'niente' && /^ActiveEffectLike\|/.test(row.form)),
    unverified('modificatori-e-dadi', 'FlatModifier, AdjustModifier, DamageDice, DamageAlteration: le applica (o no) codice dedicato per classe', row => row.outcome === 'niente' && /^(FlatModifier|AdjustModifier|DamageDice|DamageAlteration|MultipleAttackPenalty)\|/.test(row.form)),
    unverified('gradi-di-successo-e-promemoria', 'AdjustDegreeOfSuccess e Note: gradi di successo e promemoria', row => row.outcome === 'niente' && /^(AdjustDegreeOfSuccess|Note)\|/.test(row.form)),
    unverified('difese', 'Resistance, Weakness, Immunity con una condizione (ira, giunzioni, aure): la scheda di prova non le accende', row => row.outcome === 'niente' && /^(Resistance|Weakness|Immunity)\|/.test(row.form)),
    unverified('colpi-e-armi', 'Strike, AdjustStrike, ItemAlteration su armi, CriticalSpecialization, MartialProficiency: servono scelte o stati (istinto, ira, forma) o codice dedicato', row => row.outcome === 'niente' && /^(Strike|AdjustStrike|CriticalSpecialization|MartialProficiency|ItemAlteration)\|/.test(row.form)),
    unverified('altre-regole', 'aure, risorse, sensi, statistiche speciali, tratti dell\'attore e il resto', row => row.outcome === 'niente'),
];

export function groupOf(row: Row): Group {
    const group = GROUPS.find(g => g.match(row));
    if (!group) throw new Error(`Occorrenza senza gruppo: ${row.id} (${row.outcome})`);
    return group;
}

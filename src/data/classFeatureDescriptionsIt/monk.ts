import type { FeatureTestExceptions } from './_types';

/**
 * Privilegi esclusivi della classe Monk (i condivisi stanno in _comuni.ts).
 * Chiave = nome EN del privilegio (come in classFeatureNamesIt.ts); valore = descrizione IT con lo stesso HTML/annotazioni Foundry.
 * Regole di stile: README.md di questa cartella; test: src/data/classFeatureDescriptionsIt.test.ts.
 */
export const MONK_FEATURE_DESCRIPTIONS_IT: Record<string, string> = {
    'Flurry of Blows': `<p>Effettua due Colpi senz'armi. Se entrambi colpiscono la stessa creatura, combina i loro danni ai fini di resistenze e debolezze. Applica normalmente la tua penalità per attacchi multipli ai Colpi. Essendo una capacità di ostentazione, puoi usare Raffica di Colpi solo una volta per turno.</p>`,

    'Powerful Fist': `<p>I tuoi pugni sono armi letali. Il dado di danno del tuo pugno aumenta a 1d6 anziché 1d4. Non subisci la normale penalità di circostanza di –2 quando effettui un attacco letale con il tuo pugno o con qualsiasi altro attacco senz'armi.</p>`,

    'Mystic Strikes': `<p>Concentrare la tua volontà nei tuoi attacchi fisici li impregna di energia mistica. I tuoi attacchi senz'armi diventano magici, permettendo loro di superare le resistenze agli attacchi non magici. Tuttavia, hai comunque bisogno di un oggetto come @UUID[Compendium.pf2e.equipment-srd.Item.Handwraps of Mighty Blows]{Fasciature dei Colpi Possenti (+1)} per ottenere un bonus di oggetto ai tiri per colpire o aumentare i dadi di danno dell'arma dei tuoi attacchi.</p>`,

    'Incredible Movement': `<p>Ti muovi come il vento. Ottieni un bonus di status di +10 ft alla tua Velocità ogni volta che non indossi un'armatura. Il bonus aumenta di 5 ft ogni 4 livelli che hai oltre il 3°.</p>`,

    'Expert Strikes': `<p>Ti sei allenato nelle arti marziali e ora hai superato la tua precedente abilità. I tuoi gradi di competenza negli attacchi senz'armi e nelle armi semplici aumentano a esperto. Quando ottieni un colpo critico con un attacco senz'armi del gruppo rissa, ottieni il suo effetto di specializzazione critica.</p>`,

    'Path to Perfection': `<p>Hai progredito lungo il tuo personale cammino verso l'illuminazione. Scegli fra i tiri salvezza su Tempra, Riflessi o Volontà. Il tuo grado di competenza nel tiro salvezza scelto aumenta a maestro. Quando ottieni un successo nel tiro salvezza scelto, ottieni invece un successo critico.</p>`,

    'Monk Expertise': `<p>Il tuo grado di competenza nella tua CD di classe da monaco aumenta a esperto. Se hai incantesimi qi, il tuo grado di competenza nei tiri per colpire con incantesimo e nelle CD degli incantesimi aumenta a esperto.</p>`,

    'Metal Strikes': `<p>Puoi adattare il tuo corpo per effettuare attacchi senz'armi intrisi dell'energia mistica di metalli rari. I tuoi attacchi senz'armi sono considerati di ferro freddo e argento. Questo ti permette di infliggere più danni a una varietà di creature soprannaturali, come demoni, diavoli e fatati.</p>`,

    'Second Path to Perfection': `<p>Hai imparato a trovare la perfezione in ogni successo. Scegli un tiro salvezza diverso da quello che hai scelto per il tuo cammino verso la perfezione. Il tuo grado di competenza nel tiro salvezza scelto aumenta a maestro. Se ottieni un successo con il tiro salvezza scelto, ottieni invece un successo critico.</p>`,

    'Graceful Mastery': `<p>Ti muovi con perpetua grazia, deviando i colpi. Il tuo grado di competenza nella difesa senza armatura aumenta a maestro.</p>`,

    'Master Strikes': `<p>Hai affinato il tuo corpo trasformandolo in un'arma ancora più letale. I tuoi gradi di competenza negli attacchi senz'armi e nelle armi semplici aumentano a maestro.</p>`,

    'Third Path to Perfection': `<p>Hai fatto grandi progressi nei tuoi studi personali sull'illuminazione. Scegli uno dei tiri salvezza che hai selezionato per il cammino verso la perfezione o per il secondo cammino verso la perfezione. Il tuo grado di competenza nel tipo di tiro salvezza scelto aumenta a leggendario. Quando ottieni un fallimento critico nel tipo di tiro salvezza scelto, ottieni invece un fallimento. Quando ottieni un fallimento nel tipo di tiro salvezza scelto contro un effetto che infligge danni, subisci la metà dei danni.</p>`,

    'Ki Spells': `<h2>Incantesimi Ki</h2>
<p>Attingendo a una riserva interiore soprannaturale chiamata ki, puoi creare effetti magici. Alcuni talenti ti concedono incantesimi speciali chiamati incantesimi ki, un tipo di incantesimo di focalizzazione. Lanciare un incantesimo di focalizzazione costa 1 Punto Focalizzazione. Quando ottieni il tuo primo incantesimo ki, ottieni anche una riserva di focalizzazione di 1 Punto Focalizzazione. Riempi la tua riserva di focalizzazione durante i tuoi preparativi giornalieri, e recuperi 1 Punto Focalizzazione spendendo 10 minuti a usare l'attività Rifocalizzare per meditare e raggiungere la pace interiore.</p>
<p>Quando ottieni per la prima volta un incantesimo ki, decidi se i tuoi incantesimi ki sono incantesimi divini od occulti. Diventi addestrato nei tiri per colpire con incantesimo e nelle CD degli incantesimi di quella tradizione e il tuo attributo chiave per il lancio di incantesimi è Saggezza.</p>
<p>Gli incantesimi di focalizzazione sono automaticamente intensificati alla metà del tuo livello, arrotondata per eccesso. Ottenere talenti può darti più incantesimi di focalizzazione e aumentare la dimensione della tua riserva di focalizzazione, anche se la tua riserva di focalizzazione non può mai contenere più di 3 punti.</p>`,

    'Graceful Legend': `<p>Il tuo movimento sublime ti garantisce protezione e offesa senza pari. Il tuo grado di competenza nella difesa senza armatura aumenta a leggendario, e il tuo grado di competenza nella tua CD di classe da monaco aumenta a maestro. Se hai incantesimi qi, il tuo grado di competenza nei modificatori di attacco con incantesimo e nelle CD degli incantesimi aumenta a maestro.</p>`,

    'Adamantine Strikes': `<p>Quando concentri la tua volontà nei tuoi arti, i tuoi colpi sono inflessibili come il più duro dei metalli. I tuoi attacchi senz'armi sono considerati di adamantio.</p>`,

    'Perfected Form': `<p>Hai epurato l'incompetenza dalle tue tecniche. Al tuo primo Colpo del tuo turno, se ottieni meno di 10, puoi considerare il tiro per colpire come un 10. Questo è un effetto di fortuna.</p>`,
};

/**
 * Nomi ancora da tradurre in questo file. Quando aggiungi una traduzione sopra, RIMUOVI il nome da qui
 * (il test fallisce se un nome e' sia tradotto sia in questa lista, o in nessuna delle due). A fine lavoro la lista e' vuota.
 */
export const MONK_PENDING_IT: readonly string[] = [];

/** Eccezioni motivate ai controlli automatici (numeri, inglese residuo, rapporto di lunghezza) per singolo privilegio. */
export const MONK_TEST_EXCEPTIONS: FeatureTestExceptions = {};

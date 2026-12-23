import type { FeatureTestExceptions } from './_types';

/**
 * Privilegi esclusivi della classe Investigator (i condivisi stanno in _comuni.ts).
 * Chiave = nome EN del privilegio (come in classFeatureNamesIt.ts); valore = descrizione IT con lo stesso HTML/annotazioni Foundry.
 * Regole di stile: README.md di questa cartella; test: src/data/classFeatureDescriptionsIt.test.ts.
 */
export const INVESTIGATOR_FEATURE_DESCRIPTIONS_IT: Record<string, string> = {
    'On the Case': `<p>Come investigatore, consideri le tue avventure come casi in attesa di essere risolti. Ottieni un'attività e una reazione che puoi usare per indagare sui casi: @UUID[Compendium.pf2e.actionspf2e.Item.Pursue a Lead] e @UUID[Compendium.pf2e.actionspf2e.Item.Clue In].</p>`,

    'Methodology': `<p>I tuoi studi ti hanno reso esperto in molti campi, ma uno in particolare ha attirato il tuo intenso interesse. Scegli una metodologia. Le metodologie sono le seguenti:</p>
<ul>
<li>@UUID[Compendium.pf2e.classfeatures.Item.Alchemical Sciences Methodology]</li>
<li>@UUID[Compendium.pf2e.classfeatures.Item.Empiricism Methodology]</li>
<li>@UUID[Compendium.pf2e.classfeatures.Item.Forensic Medicine Methodology]</li>
<li>@UUID[Compendium.pf2e.classfeatures.Item.Interrogation Methodology]</li>
</ul>`,

    'Devise a Stratagem': `<p>Puoi simulare una battaglia nella tua mente, usando il cervello anziché i muscoli per eseguire un attacco.</p>
<p>Ottieni l'azione @UUID[Compendium.pf2e.actionspf2e.Item.Devise a Stratagem].</p>`,

    'Strategic Strike': `<p>Quando colpisci con attenzione e lungimiranza, infliggi un colpo rivelatore. Quando effettui un Colpo che aggiunge il tuo modificatore di Intelligenza al tiro per colpire grazie a @UUID[Compendium.pf2e.classfeatures.Item.Devise a Stratagem]{Escogitare uno Stratagemma}, infliggi 1d6 danni di precisione aggiuntivi.</p>
<p>Man mano che il tuo livello da investigatore aumenta, aumenta anche la letalità del tuo colpo strategico. Aumenta di uno il numero di dadi al 5°, 9°, 13° e 17° livello.</p>`,

    'Keen Recollection': `<p>Puoi ricordare fatti pertinenti su argomenti che non sono la tua specialità. Il tuo bonus di competenza alle prove di abilità senza addestramento per @UUID[Compendium.pf2e.actionspf2e.Item.Recall Knowledge] è pari al tuo livello anziché a +0.</p>`,

    'Skillful Lessons': `<p>Al 3° livello e a ogni livello dispari successivo, ottieni un talento di abilità. Questo talento deve riguardare un'abilità basata su Intelligenza, Saggezza o Carisma, oppure l'abilità che hai ottenuto dalla tua metodologia.</p>`,

    'Investigator Expertise': `<p>Hai affinato le tue tecniche investigative a un livello eccezionale. Il tuo bonus di circostanza da @UUID[Compendium.pf2e.actionspf2e.Item.Pursue a Lead] aumenta a +2. Il tuo grado di competenza nella tua CD di classe da investigatore aumenta a esperto.</p>`,

    'Deductive Improvisation': `<p>Usi le tue capacità di deduzione per svolgere qualsiasi compito sia necessario per risolvere il caso.</p>
<p>Puoi tentare qualsiasi prova che richieda di essere addestrato in un'abilità, anche se sei senza addestramento in essa; puoi tentare qualsiasi prova che richieda competenza da esperto in un'abilità purché tu sia addestrato in essa; e puoi tentare qualsiasi prova che richieda competenza da maestro in un'abilità purché tu abbia competenza da esperto in essa.</p>`,

    'Dogged Will': `<p>Nella tua ricerca della verità e della conoscenza, non ti lasci dissuadere. Il tuo grado di competenza nei tiri salvezza su Volontà aumenta a maestro. Quando ottieni un successo in un tiro salvezza su Volontà, ottieni invece un successo critico.</p>`,

    'Savvy Reflexes': `<p>Con l'occhio attento ai pericoli in arrivo, ti tieni magistralmente fuori dalla portata del pericolo. Il tuo grado di competenza nei tiri salvezza su Riflessi aumenta a maestro. Quando ottieni un successo in un tiro salvezza su Riflessi, ottieni invece un successo critico.</p>`,

    'Greater Dogged Will': `<p>La tua forza di volontà diventa davvero infrangibile.</p>
<p>Il tuo grado di competenza nei tiri salvezza su Volontà aumenta a leggendario. Quando ottieni un successo in un tiro salvezza su Volontà, ottieni un successo critico. Quando ottieni un fallimento critico in un tiro salvezza su Volontà, ottieni invece un fallimento. Quando ottieni un fallimento in un tiro salvezza su Volontà contro un effetto che infligge danni, subisci la metà dei danni.</p>`,

    'Master Detective': `<p>Come detective maestro, puoi risolvere qualsiasi caso e trovare tutti gli indizi disponibili. La tua reputazione ti precede, e persino i criminali e gli imbroglioni più abili ti temono. Il tuo grado di competenza nella tua CD di classe da investigatore aumenta a maestro.</p>
<p>Inoltre, se entri in un nuovo luogo che contiene un altro indizio per rispondere alla domanda al centro di una delle tue indagini attive, il GM ti informa dell'esistenza dell'indizio e del suo tipo: un oggetto, una persona, un effetto di incantesimo o simili. Quando trovi l'indizio, il GM ti informa che l'hai fatto.</p>
<p>Se nel luogo c'è più di un indizio, il GM ne sceglie uno di cui informarti. Quando trovi uno qualsiasi degli indizi in quel luogo, il GM ti informa che l'hai fatto, anche se non era l'indizio che aveva scelto o ci sono altri indizi che non hai ancora trovato.</p>`,
    'Palatine Detective': `<p>Che sia stato su invito di un membro anziano dell'Ordine Esoterico dell'Occhio Palatino, dopo un rigoroso processo di selezione, o per un capriccio del destino, di recente hai affrontato un rituale segreto che coinvolgeva <em>I Vangeli Perduti di Tabris</em> e che ti ha concesso una maggiore comprensione sia del divino sia dell'occulto. Nemmeno tu sei certo dell'origine o dello scopo delle forze che ti hanno concesso queste capacità, ma sai che la chiave per rispondere a quella domanda e ampliare il tuo potere è nascosta dietro le parole criptiche dei molti testi antichi che attendono ancora di essere scoperti ed esaminati. Se scegli questo archetipo di classe, devi scegliere Dedizione del Detective Palatino come tuo talento di classe di 2° livello.</p>
<p><strong>Prerequisiti:</strong> Devi essere un investigatore. Sei affiliato all'Ordine Esoterico dell'Occhio Palatino.</p>
<p><strong>Adattamenti del Detective Palatino:</strong> Invece di scegliere una metodologia fra quelle disponibili alla classe dell'investigatore, hai la metodologia Esoterica (vedi sotto).</p><h2>Metodologia Esoterica</h2><p>Diventi addestrato in Occultismo o Religione e ottieni il talento di abilità @UUID[Compendium.pf2e.feats-srd.Item.Quick Identification]. Inoltre, scegli un trucchetto comune dalla lista degli incantesimi divini e un trucchetto comune dalla lista degli incantesimi occulti. Puoi lanciare quegli incantesimi come incantesimi innati a volontà. Diventi addestrato nelle statistiche modificatore per colpire con incantesimo e CD degli incantesimi. L'Intelligenza è il tuo attributo da incantatore.</p>`,
    'Alchemical Sciences Methodology': `<p>La tua metodologia pone l'accento sull'analisi chimica e alchemica, raccogliendo informazioni da particelle e fluidi insoliti trovati sulla scena. Possiedi abbastanza competenza alchemica da mettere insieme qualche tintura che ti aiuti nei tuoi casi.</p>
<p>Sei addestrato in Artigianato e ottieni il talento di abilità @UUID[Compendium.pf2e.feats-srd.Item.Alchemical Crafting]. Inizi con un libro di formule standard, che contiene le formule di due oggetti alchemici comuni di 1° livello a tua scelta (devono essere elisir o strumenti), oltre alle formule ottenute da Fabbricare Oggetti Alchemici. Ogni volta che ottieni un livello, impari la formula di un elisir alchemico comune o di uno strumento alchemico comune di qualsiasi livello dell'oggetto che puoi creare.</p>
<p>Durante i preparativi giornalieri, puoi creare un numero di fiale versatili pari al tuo modificatore di Intelligenza. Le statistiche delle fiale versatili compaiono nella classe dell'alchimista.</p>
<p>Ottieni l'azione @UUID[Compendium.pf2e.actionspf2e.Item.Quick Tincture], che puoi usare per trasformare una di queste fiale in un elisir o in uno strumento alchemico di cui conosci la formula. Se hai la capacità di creare fiale versatili da più di una fonte (come l'archetipo multiclasse dell'alchimista), puoi usare qualsiasi delle tue fiale versatili per qualsiasi capacità che possiedi e che le richieda.</p>`,
    'Empiricism Methodology': `<p>Tutto si riduce ai dati. Calcolare statistiche, elaborare numeri e usare il ragionamento induttivo ti permette di determinare l'esito più probabile di qualsiasi scenario, e qualsiasi cosa fuori posto attira la tua acuta attenzione.</p>
<p>Sei addestrato in un'abilità basata su Intelligenza a tua scelta. Ottieni il talento da investigatore @UUID[Compendium.pf2e.feats-srd.Item.That's Odd] e l'azione gratuita @UUID[Compendium.pf2e.actionspf2e.Item.Expeditious Inspection].</p>`,
    'Forensic Medicine Methodology': `<p>Hai imparato che nella maggior parte dei casi, specialmente negli omicidi, i criminali tendono a lasciare sul corpo più prove del crimine di quante vorrebbero credere. Le informazioni ricavate da lividi, fratture ossee, schizzi di sangue e persino dal ciclo vitale degli insetti necrofagi possono fornire indizi preziosi che aiutano a ricostruire la scena.</p>
<p>Sei addestrato in Medicina e ottieni i talenti di abilità @UUID[Compendium.pf2e.feats-srd.Item.Forensic Acumen] e @UUID[Compendium.pf2e.feats-srd.Item.Battle Medicine]. Quando usi Medicina di Combattimento, con un successo il bersaglio recupera Punti Ferita aggiuntivi pari al tuo livello, e diventa temporaneamente immune per solo 1 ora, non 1 giorno</p>`,
    'Greater Resolve': `<p>Il tuo incredibile addestramento ti concede resilienza mentale.</p>
<p>Il tuo grado di competenza nei tiri salvezza su Volontà aumenta a leggendario. Quando ottieni un successo in un tiro salvezza su Volontà, ottieni un successo critico. Quando ottieni un fallimento critico in un tiro salvezza su Volontà, ottieni invece un fallimento. Quando ottieni un fallimento in un tiro salvezza su Volontà contro un effetto che infligge danni, subisci la metà dei danni.</p>`,
    'Interrogation Methodology': `<p>Le persone non possono fare a meno di fidarsi di te, per la tua naturale simpatia o per la tua ferma insistenza nell'attenerti alla verità. Hai un modo di fare che spinge gli altri a parlare, e hai sviluppato tecniche di interrogatorio che ti aiutano ad arrivare alla verità nelle tue indagini.</p>
<p>Sei addestrato in Diplomazia. Ottieni il talento di abilità Non C'È Motivo di Allarmarsi. Puoi anche Seguire una Pista nello stesso momento in cui usi @UUID[Compendium.pf2e.actionspf2e.Item.Make an Impression], purché tu faccia una domanda relativa alla creatura con cui stai conversando o a un argomento della vostra conversazione. Ottieni anche l'azione Domanda Mirata.</p>`,
};

/**
 * Nomi ancora da tradurre in questo file. Quando aggiungi una traduzione sopra, RIMUOVI il nome da qui
 * (il test fallisce se un nome e' sia tradotto sia in questa lista, o in nessuna delle due). A fine lavoro la lista e' vuota.
 */
export const INVESTIGATOR_PENDING_IT: readonly string[] = [];

/** Eccezioni motivate ai controlli automatici (numeri, inglese residuo, rapporto di lunghezza) per singolo privilegio. */
export const INVESTIGATOR_TEST_EXCEPTIONS: FeatureTestExceptions = {};

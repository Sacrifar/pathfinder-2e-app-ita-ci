/**
 * Sintesi italiane dei benefici degli implementi del Taumaturgo (Iniziato / Adepto / Intensificare la Vulnerabilità / Paragone).
 * Corrispondono alle sintesi inglesi di THAUMATURGE_IMPLEMENTS (src/utils/thaumaturgeImplement.ts), chiavi = id dell'implemento.
 * Terminologia allineata a classFeatureDescriptionsIt/thaumaturge.ts, actions.it.json e classFeatureNamesIt.ts.
 * Traduzioni italiane non ufficiali.
 */

export interface ThaumaturgeImplementBenefitsIt {
    initiate: string;
    adept: string;
    intensify: string;
    paragon: string;
}

export const THAUMATURGE_IMPLEMENT_BENEFITS_IT: Record<string, ThaumaturgeImplementBenefitsIt> = {
    amulet: {
        initiate: "Ottieni la reazione Sospensione dell'Amuleto.",
        adept: "Sospensione dell'Amuleto concede anche resistenza 5 (10 al 15° livello) a un tipo di danno dell'attacco che l'ha innescata, fino all'inizio del tuo prossimo turno.",
        intensify: 'Bonus di stato di +2 alla CA e ai tiri salvezza contro il bersaglio del tuo Sfruttare la Vulnerabilità.',
        paragon: "Sospensione dell'Amuleto ha come bersaglio te e tutti gli alleati entro 15 ft; tutti ottengono la resistenza persistente.",
    },
    bell: {
        initiate: "Ottieni l'attività Suonare la Campana.",
        adept: 'Le condizioni di Suonare la Campana durano 3 round invece di 1.',
        intensify: 'Quando Colpisci con successo il bersaglio del tuo Sfruttare la Vulnerabilità, subisce una penalità di stato di -2 (-3 con un colpo critico) ai tiri salvezza contro Suonare la Campana per 1 round.',
        paragon: "I valori delle condizioni di Suonare la Campana aumentano a 2 (3 con un fallimento critico) e può scattare in risposta al Colpo o all'incantesimo di qualsiasi nemico (fino all'inizio del tuo prossimo turno).",
    },
    censer: {
        initiate: "Emanazione di fumo di 10 ft: le creature subiscono una penalità di circostanza di -1 alle prove di Percezione e ai tiri per colpire a distanza contro le creature nel fumo. Accendi o spegni come azione gratuita. Ottieni l'azione Dondolare l'Incensiere.",
        adept: 'Scegli la dimensione del fumo (3, 4,5 o 6 m); la prima volta ogni round che un nemico nel fumo Lancia un Incantesimo o compie un\'azione linguistica deve effettuare un tiro salvezza o diventare Nauseato 1 (2 con un fallimento critico).',
        intensify: 'Quando Colpisci con successo il bersaglio del tuo Sfruttare la Vulnerabilità mentre si trova nel tuo fumo, subisce 1d6 danni persistenti da veleno (2d6 con un colpo critico).',
        paragon: "I nemici nel fumo tirano due volte i tiri salvezza per recuperare da Nauseato (prendono il peggiore); Dondolare l'Incensiere diventa una volta per round; le creature che falliscono il tiro salvezza del beneficio da adepto sono anche Rallentate 1 finché sono Nauseate.",
    },
    chalice: {
        initiate: "Ottieni l'azione Bere dal Calice (un sorso concede PF temporanei pari al tuo livello, minimo 3; oppure svuota il calice per curare).",
        adept: "Dopo un colpo critico perforante o tagliente di un nemico, o danni persistenti da sanguinamento, entro 30 ft, Bere dal Calice concede un ristoro maggiore: PF temporanei pari al doppio del tuo livello con un sorso, 5 Punti Ferita per livello se si svuota il calice.",
        intensify: 'Finché ti trovi entro 30 ft dal bersaglio del tuo Sfruttare la Vulnerabilità, Bere dal Calice aggiunge il tuo livello in PF temporanei (sorso) o il doppio del tuo livello in cure (svuotato).',
        paragon: 'Chi beve riduce di 1 Maldestro, Infiacchito, Spaventato, Stupefatto, Stordito e Prosciugato, e il calice tenta di controbilanciare veleni, malattie e maledizioni.',
    },
    lantern: {
        initiate: "Accendi o spegni come azione gratuita: emanazione di 20 ft di luce intensa che rivela ciò che non si vede; tu e gli alleati nell'aura ottenete un bonus di stato di +1 alle prove di Percezione visiva.",
        adept: "L'aura aumenta a 30 ft e rivela le creature Invisibili ed eteree (restano Occultate).",
        intensify: "L'aura raddoppia di dimensione; i bonus di stato aumentano a +2 contro il bersaglio del tuo Sfruttare la Vulnerabilità, che subisce una penalità di stato di -2 alle prove di Inganno e Furtività nell'aura.",
        paragon: "L'aura aumenta a 40 ft e rivela illusioni, trasformazioni e metamorfosi tramite prove di controbilanciamento segrete.",
    },
    mirror: {
        initiate: "Ottieni l'azione Riflesso dello Specchio.",
        adept: "Quando un nemico adiacente ti infligge danni mentre Riflesso dello Specchio è attivo, azione gratuita: il tuo sé riflesso esplode infliggendo 2 + metà del tuo livello danni taglienti in un'emanazione di 5 ft.",
        intensify: 'Diventi Occultato per il bersaglio del tuo Sfruttare la Vulnerabilità.',
        paragon: 'Quando usi Riflesso dello Specchio, uno dei tuoi sé può usare subito Interagire, Cercare o Colpire.',
    },
    regalia: {
        initiate: "Bonus di circostanza di +1 alle prove di Inganno, Diplomazia e Intimidire; l'aura ispiratrice di 15 ft concede un bonus di stato di +1 ai tiri salvezza contro la paura.",
        adept: "Il bonus alle abilità aumenta a +2 (con competenza maestro); l'aura si applica a tutti i tiri salvezza mentali e concede un bonus di stato di +2 ai tiri per i danni (+3 all'11° livello).",
        intensify: 'Quando Colpisci con successo il bersaglio del tuo Sfruttare la Vulnerabilità, un alleato che puoi vedere ottiene un bonus di circostanza di +1 ai tiri per colpire contro di esso (+2 con un colpo critico).',
        paragon: "I fallimenti critici in Costringere, Fare Buona Impressione e Richiedere diventano fallimenti; gli alleati nell'aura non sono Impreparati per il fiancheggiamento a meno che non lo sia anche tu.",
    },
    shield: {
        initiate: "Ottieni il talento generale Blocco con lo Scudo; il tuo implemento scudo scende a 1 PF invece di essere distrutto.",
        adept: "Bonus di stato ai tiri salvezza contro la magia pari al bonus di circostanza alla CA del tuo scudo; Blocco con lo Scudo può scattare con danni non fisici dovuti alla magia.",
        intensify: 'Quando Colpisci con successo il bersaglio del tuo Sfruttare la Vulnerabilità, il tuo scudo recupera PF pari a metà del tuo livello (oppure ottiene Durezza pari al tuo modificatore di Carisma se ha già tutti i PF).',
        paragon: 'I bonus di circostanza del tuo scudo si applicano anche agli alleati entro 15 ft, e puoi usare Blocco con lo Scudo per loro.',
    },
    tome: {
        initiate: 'Bonus di circostanza di +1 a Ricordare Conoscenza; ogni giorno ottieni competenza addestrato temporanea in due abilità (esperto/addestrato al 3° livello, entrambe esperto al 5°).',
        adept: "Usa Ricordare Conoscenza all'inizio di ogni turno su una creatura che osservi; con un successo, bonus di circostanza di +1 al tuo prossimo tiro per colpire contro di essa. Le abilità temporanee migliorano a esperto e maestro (entrambe maestro al 9° livello).",
        intensify: 'Quando usi Intensificare la Vulnerabilità, metti da parte un d20 da usare per un tiro per colpire per Colpire il bersaglio del tuo Sfruttare la Vulnerabilità (effetto di fortuna).',
        paragon: "Tira Conoscenza Esoterica per l'iniziativa con un bonus di circostanza di +3; il bonus a Ricordare Conoscenza del tomo diventa +2; il bonus ai tiri per colpire del beneficio da adepto si applica a tutti i tuoi tiri per colpire fino al tuo prossimo turno.",
    },
    wand: {
        initiate: "Scegli freddo, elettricità o fuoco; ottieni l'attività Scagliare Magia.",
        adept: 'Gittata 120 ft; scegli un secondo tipo di danno e ottieni un effetto aggiuntivo per ciascun tipo (gelo, scossa, ustione).',
        intensify: 'Scagliare Magia contro il bersaglio del tuo Sfruttare la Vulnerabilità ottiene un bonus di stato ai danni pari al tuo livello.',
        paragon: 'Gittata 180 ft; scegli ogni volta fra tutti e tre i tipi di danno; può colpire un\'esplosione di 20 ft.',
    },
    weapon: {
        initiate: "Ottieni la reazione Interruzione dell'Implemento; al 5° livello ottieni anche l'effetto di specializzazione critica dell'arma.",
        adept: "Quando il Colpo di Interruzione dell'Implemento fallisce (non in modo critico), infliggi 1 danno del tipo dell'arma più il bonus alla debolezza.",
        intensify: 'Bonus di stato di +2 ai tiri per colpire contro il bersaglio del tuo Sfruttare la Vulnerabilità.',
        paragon: "Interruzione dell'Implemento interrompe l'azione che l'ha innescata con un colpo a segno, non solo con un colpo critico.",
    },
};

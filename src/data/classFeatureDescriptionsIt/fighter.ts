import type { FeatureTestExceptions } from './_types';

/**
 * Privilegi esclusivi della classe Fighter (i condivisi stanno in _comuni.ts).
 * Chiave = nome EN del privilegio (come in classFeatureNamesIt.ts); valore = descrizione IT con lo stesso HTML/annotazioni Foundry.
 * Regole di stile: README.md di questa cartella; test: src/data/classFeatureDescriptionsIt.test.ts.
 */
export const FIGHTER_FEATURE_DESCRIPTIONS_IT: Record<string, string> = {
    'Reactive Strike': "<p>Sempre attento alle debolezze, puoi attaccare rapidamente i nemici che lasciano un varco nelle loro difese. Ottieni la reazione @UUID[Compendium.pf2e.actionspf2e.Item.Reactive Strike].</p>",
    'Bravery': "<p>Dopo aver affrontato innumerevoli nemici e il caos della battaglia, hai imparato a restare saldo di fronte alla paura. Il tuo grado di competenza nei tiri salvezza su Volontà aumenta a esperto. Quando ottieni un successo in un tiro salvezza su Volontà contro un effetto di paura, ottieni invece un successo critico. Inoltre, ogni volta che ottieni la condizione @UUID[Compendium.pf2e.conditionitems.Item.Frightened], riduci il suo valore di 1.</p>",
    'Fighter Weapon Mastery': "<p>Le ore trascorse ad allenarti con le tue armi preferite, imparando e sviluppando nuove tecniche di combattimento, ti hanno reso particolarmente efficace con le armi che hai scelto. Scegli un gruppo di armi. Il tuo grado di competenza aumenta a maestro con le armi semplici, le armi marziali e gli attacchi senz'armi di quel gruppo, e a esperto con le armi avanzate di quel gruppo. Ottieni accesso agli effetti di specializzazione critica di tutte le armi e gli attacchi senz'armi per cui hai competenza da maestro.</p>",
    'Battlefield Surveyor': "<p>Che tu stia valutando un esercito nemico o semplicemente montando la guardia, eccelli nell'osservare i tuoi nemici. Il tuo grado di competenza in Percezione aumenta a maestro. Inoltre, ottieni un bonus di circostanza +2 alle prove di Percezione per l'iniziativa, il che ti rende più rapido a reagire durante il combattimento.</p>",
    'Combat Flexibility': "<p>Puoi preparare le tue tattiche in base alle diverse situazioni. Quando effettui i tuoi preparativi giornalieri, ottieni un talento del guerriero di 8° livello o inferiore di cui soddisfi i prerequisiti e che non possiedi già. Puoi usare quel talento fino ai tuoi successivi preparativi giornalieri.</p>",
    'Fighter Expertise': "<p>Le tue tecniche collaudate ti hanno reso ancora più temibile. Il tuo grado di competenza nella tua CD di classe da guerriero aumenta a esperto.</p>",
    'Weapon Legend': "<p>Hai appreso tecniche di combattimento che si applicano a tutti gli armamenti e hai sviluppato un'abilità senza pari con le tue armi preferite. I tuoi gradi di competenza con le armi semplici, le armi marziali e gli attacchi senz'armi aumentano a maestro. Il tuo grado di competenza con le armi avanzate aumenta a esperto.</p>\n<p>Puoi scegliere un gruppo di armi e aumentare a leggendario i tuoi gradi di competenza con tutte le armi semplici, le armi marziali e gli attacchi senz'armi di quel gruppo di armi, e a maestro con tutte le armi avanzate di quel gruppo di armi.</p>",
    'Tempered Reflexes': "<p>Riflessi allenati ti permettono di trovare scampo perfino di fronte a esplosioni cataclismatiche. Il tuo grado di competenza nei tiri salvezza su Riflessi aumenta a maestro. Quando ottieni un successo in un tiro salvezza su Riflessi, ottieni invece un successo critico.</p>",
    'Improved Flexibility': "<p>La tua vasta esperienza ti dà una capacità ancora maggiore di adattarti alle sfide di ogni giorno. Quando usi Versatilità in Combattimento, puoi ottenere due talenti del guerriero invece di uno. Mentre il primo talento deve comunque essere di 8° livello o inferiore, il secondo talento può arrivare fino al 14° livello, e puoi usare il primo talento per soddisfare i prerequisiti del secondo. Devi soddisfare tutti i prerequisiti dei talenti.</p>",
    'Versatile Legend': "<p>Sei quasi senza rivali con qualsiasi arma. I tuoi gradi di competenza con le armi semplici, le armi marziali e gli attacchi senz'armi aumentano a leggendario, e il tuo grado di competenza con le armi avanzate aumenta a maestro. Il tuo grado di competenza nella tua CD di classe da guerriero aumenta a maestro.</p>",
    'Warrior of Legend': `<p>Hai ricevuto una benedizione che garantirà la tua ascesa a leggenda e una maledizione che preannuncia la tua inevitabile caduta. Devi scegliere Dedizione del Guerriero Leggendario come tuo talento di classe di 2° livello.</p>
<p><strong>Prerequisiti:</strong> Devi essere un guerriero.</p>
<p><strong>Adattamenti del Guerriero Leggendario:</strong> Sei senza addestramento nelle armature pesanti.</p>
<p>I privilegi di classe Esperienza con le Armature e Maestria con le Armature migliorano il tuo grado di competenza solo per le armature leggere, le armature medie e la difesa senza armatura. Non ottieni Parare con lo Scudo come privilegio di classe. Sei addestrato sia in Acrobazia sia in Atletica, invece che in una o nell'altra.</p>
<p>Scegli un tipo di danno fisico, che diventa la tua debolezza maledetta: contundente, perforante o tagliente. Ottieni debolezza a questo tipo di danno pari a metà del tuo livello (minimo 1).</p>
<p>Ottieni @UUID[Compendium.pf2e.feats-srd.Item.Diehard] come talento bonus, ma diventi @UUID[Compendium.pf2e.conditionitems.Item.Doomed]{Condannato 2} ogni volta che subisci danni dalla tua debolezza maledetta (a meno che il tuo valore di Condannato non sia già più alto).</p>
<p>I privilegi di classe Maestria con le Armi da Guerriero e Combattente Leggendario ti concedono una competenza maggiore sia con le lance sia con le armi in asta, ma non puoi scegliere nessun altro gruppo di armi con questi privilegi di classe.</p>`,
};

/**
 * Nomi ancora da tradurre in questo file. Quando aggiungi una traduzione sopra, RIMUOVI il nome da qui
 * (il test fallisce se un nome e' sia tradotto sia in questa lista, o in nessuna delle due). A fine lavoro la lista e' vuota.
 */
export const FIGHTER_PENDING_IT: readonly string[] = [
];

/** Eccezioni motivate ai controlli automatici (numeri, inglese residuo, rapporto di lunghezza) per singolo privilegio. */
export const FIGHTER_TEST_EXCEPTIONS: FeatureTestExceptions = {};

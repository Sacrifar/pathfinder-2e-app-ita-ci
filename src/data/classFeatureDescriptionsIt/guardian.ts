import type { FeatureTestExceptions } from './_types';

/**
 * Privilegi esclusivi della classe Guardian (i condivisi stanno in _comuni.ts).
 * Chiave = nome EN del privilegio (come in classFeatureNamesIt.ts); valore = descrizione IT con lo stesso HTML/annotazioni Foundry.
 * Regole di stile: README.md di questa cartella; test: src/data/classFeatureDescriptionsIt.test.ts.
 */
export const GUARDIAN_FEATURE_DESCRIPTIONS_IT: Record<string, string> = {
    'Taunt': "<p>Spesso il modo migliore per proteggere i tuoi alleati è fare in modo che il nemico voglia attaccare te. Ottieni l'azione @UUID[Compendium.pf2e.actionspf2e.Item.Taunt]{Provocare}.</p>",
    "Guardian's Techniques": "<p>Come guardiano, hai imparato alcune tecniche per tenere al sicuro i tuoi alleati.</p><h3>Sempre Pronto</h3><p>Ottieni sempre una reazione ogni volta che tiri l'iniziativa per un combattimento, ma puoi usarla solo per reazioni dei talenti o dei privilegi di classe del guardiano. Come di consueto, il GM può comunque stabilire che tu possa usare altre reazioni prima del tuo primo turno, in base alla situazione.</p><h3>Intercettare l'Attacco</h3><p>Tieni al sicuro i tuoi protetti da ogni danno, anche a costo di farti male tu stesso. Ottieni la reazione @UUID[Compendium.pf2e.actionspf2e.Item.Intercept Attack]{Intercettare l'Attacco}.</p>",
    "Guardian's Armor": "<p>Anche quando vieni colpito, la tua armatura ti protegge da una parte del danno. Mentre indossi un'armatura media o pesante, ottieni resistenza ai danni fisici pari a 1 + metà del tuo livello. Inoltre, puoi riposare normalmente mentre indossi un'armatura media o pesante.</p>",
    'Tough To Kill': "<p>La protezione offerta dalla tua armatura fa sì che, anche se cadi, tu impieghi più tempo a morire. Ottieni il talento generale @UUID[Compendium.pf2e.feats-srd.Item.Diehard]{Duro a Morire}. Se hai già il talento Duro a Morire, puoi riaddestrarlo quando ottieni Duro da Uccidere. Inoltre, la prima volta ogni giorno in cui verresti ridotto a @UUID[Compendium.pf2e.conditionitems.Item.Dying]{Morente} 3 o più, rimani invece Morente 2.</p>",
    'Unbreakable Expertise': "<p>Grazie all'addestramento, comprendi come parare al meglio i colpi con la tua armatura. Il tuo grado di competenza con l'armatura media e l'armatura pesante aumenta a esperto.</p>",
    'Reaction Time': "<p>Sei sempre all'erta di fronte al pericolo e puoi reagire in un istante. Il tuo grado di competenza in Percezione aumenta a esperto. All'inizio di ciascuno dei tuoi turni, ottieni una reazione aggiuntiva che puoi usare solo per reazioni dei talenti o dei privilegi di classe del guardiano (incluso @UUID[Compendium.pf2e.feats-srd.Item.Shield Block]{Parare con lo Scudo}). Se hai il privilegio di classe Sempre Pronto, ottieni questa reazione aggiuntiva anche quando tiri l'iniziativa per un combattimento.</p>",
    'Guardian Expertise': "<p>La tua figura corazzata è più imponente. Il tuo grado di competenza per la tua CD di classe del guardiano aumenta a esperto.</p>",
    'Unbreakable Mastery': "<p>Racchiuso nell'acciaio, respingi la maggior parte degli attacchi. Il tuo grado di competenza con l'armatura media e l'armatura pesante aumenta a maestro. Il tuo grado di competenza con l'armatura leggera e con la difesa senza armatura aumenta a esperto.</p>",
    'Unbreakable Legend': "<p>Sei diventato un baluardo quasi impenetrabile. I tuoi gradi di competenza con l'armatura media e pesante aumentano a leggendario. I tuoi gradi di competenza con l'armatura leggera e con la difesa senza armatura aumentano a maestro.</p>",
    'Unyielding Resolve': "<p>Saldo come la tua armatura, ti rifiuti di cedere. Il tuo grado di competenza nei tiri salvezza su Volontà aumenta a maestro. Quando ottieni un successo in un tiro salvezza su Volontà, ottieni invece un successo critico.</p>",
    'Guardian Mastery': "<p>Sei noto più per la tua armatura che per la persona al suo interno. Il tuo grado di competenza per la tua CD di classe del guardiano aumenta a maestro. Mentre indossi un'armatura, quando tenti un tiro salvezza su Riflessi per evitare un effetto che infligge danni, come una @UUID[Compendium.pf2e.spells-srd.Item.Fireball]{Palla di Fuoco}, puoi aggiungere il bonus di oggetto alla CA della tua armatura invece del tuo modificatore di Destrezza; se la tua armatura ha il tratto baluardo, aumenta questo bonus di 1. Se ottieni un successo quando lo fai, ottieni invece un successo critico.</p>",
};

/**
 * Nomi ancora da tradurre in questo file. Quando aggiungi una traduzione sopra, RIMUOVI il nome da qui
 * (il test fallisce se un nome e' sia tradotto sia in questa lista, o in nessuna delle due). A fine lavoro la lista e' vuota.
 */
export const GUARDIAN_PENDING_IT: readonly string[] = [
];

/** Eccezioni motivate ai controlli automatici (numeri, inglese residuo, rapporto di lunghezza) per singolo privilegio. */
export const GUARDIAN_TEST_EXCEPTIONS: FeatureTestExceptions = {};

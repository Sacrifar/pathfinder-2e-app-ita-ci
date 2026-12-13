import type { FeatureTestExceptions } from './_types';

/**
 * Privilegi esclusivi della classe Gunslinger (i condivisi stanno in _comuni.ts).
 * Chiave = nome EN del privilegio (come in classFeatureNamesIt.ts); valore = descrizione IT con lo stesso HTML/annotazioni Foundry.
 * Regole di stile: README.md di questa cartella; test: src/data/classFeatureDescriptionsIt.test.ts.
 */
export const GUNSLINGER_FEATURE_DESCRIPTIONS_IT: Record<string, string> = {
    'Gunslinger\'s Way': `<p>Tutti i pistoleri seguono una Via particolare, una combinazione di filosofia e stile di combattimento che definisce sia come combattono sia le armi in cui eccellono. Al 1° livello, la tua Via ti concede una gesta iniziale, un'azione di ricarica unica chiamata ricarica del pistolero e competenza in una particolare abilità. Ottieni anche gesta avanzate e maggiori ai livelli successivi, oltre all'accesso a talenti specifici della Via.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Way of the Drifter]{Via del Vagabondo}</strong> Vaghi per il campo di battaglia, ugualmente a tuo agio dentro e fuori dalla mischia.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Way of the Pistolero]{Via del Pistolero}</strong> Mantieni con cura la distanza dei 10 passi di un duellante, pistola in mano.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Way of the Sniper]{Via del Cecchino}</strong> Pratichi uno stile di tiro metodico, colpendo da un riparo lontano.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Way of the Vanguard]{Via dell'Avanguardia}</strong> Ti affidi a uno stile di combattimento brutale che usa armi pesanti e attacchi esplosivi.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Way of the Triggerbrand]{Via del Triggerbrand}</strong> Preferisci armi da fuoco che funzionano bene come armi sia nel combattimento in mischia sia in quello a distanza</p>`,
    'Slinger\'s Precision': `<p>Infliggi +2 danni di precisione extra con i Colpi effettuati usando balestre non a ripetizione e infliggi 1d4 danni di precisione extra con i Colpi usando armi da fuoco non a ripetizione.</p>
<p>Se hai leggenda del pistolero, infliggi invece +3 danni di precisione aggiuntivi con i Colpi usando balestre non a ripetizione e 1d6 danni di precisione aggiuntivi con i Colpi usando armi da fuoco non a ripetizione.</p>
<p>Se stai usando un'arma combinata la cui forma a distanza è un'arma da fuoco o una balestra, usi la tua competenza con le armi da fuoco e le balestre per gli attacchi effettuati con la configurazione in mischia di quell'arma.</p>`,
    'Stubborn': `<p>Non ti piace sentirti dire cosa fare e non ti arrendi. Il tuo grado di competenza nei tiri salvezza su Volontà aumenta a esperto. Quando fallisci, ma non ottieni un fallimento critico, in un tiro salvezza su Volontà contro un effetto che ti darebbe la condizione Controllato, puoi effettuare un secondo tiro salvezza contro l'effetto all'inizio del tuo turno successivo. Se il secondo tiro salvezza ha successo, la condizione Controllato termina, anche se gli altri effetti restano. Come di consueto, fallire questo secondo tiro salvezza non ti permette di effettuarne un terzo nel turno successivo.</p>`,
    'Gunslinger Weapon Mastery': `<p>Comprendi appieno il modo migliore di sfruttare le tue armi uniche. Il tuo grado di competenza aumenta a maestro con le armi da fuoco e le balestre semplici e marziali. Il tuo grado di competenza nelle armi da fuoco e nelle balestre avanzate, nelle armi semplici, nelle armi marziali e negli attacchi senz'armi aumenta a esperto. Ottieni accesso agli effetti di specializzazione critica per le armi da fuoco e le balestre.</p>`,
    'Gunslinger Expertise': `<p>I tuoi colpi speciali diventano più difficili da prevedere o a cui resistere per gli avversari. Il tuo grado di competenza nella tua CD di classe da pistolero aumenta a esperto.</p>`,
    'Advanced Deed': `<p>Hai imparato una nuova e potente tecnica della Via che hai scelto. Ottieni la capacità di gesta avanzata della Via che hai scelto al 1° livello.</p>`,
    'Blast Dodger': `<p>I tuoi riflessi hanno un grilletto sensibile. Il tuo grado di competenza nei tiri salvezza su Riflessi aumenta a maestro. Quando ottieni un successo in un tiro salvezza su Riflessi, ottieni invece un successo critico.</p>`,
    'Gunslinging Legend': `<p>Hai imparato tecniche uniche per impugnare armi da fuoco e balestre che ti danno un'abilità impareggiabile nel loro uso. Il tuo grado di competenza aumenta a leggendario con le armi da fuoco e le balestre semplici e marziali e a maestro con le armi da fuoco e le balestre avanzate. Il tuo grado di competenza nelle armi semplici, nelle armi marziali e negli attacchi senz'armi aumenta a maestro.</p>`,
    'Greater Deed': `<p>Hai padroneggiato la tecnica suprema della Via che hai scelto. Ottieni la capacità di gesta maggiore della Via che hai scelto al 1° livello.</p>`,
    'Shootist\'s Edge': `<p>Metti a segno tiri che altri ritengono impossibili. Il tuo grado di competenza nella tua CD di classe da pistolero aumenta a maestro. Quando usi un'arma a distanza in cui hai competenza di maestro o superiore, ignori la penalità per attaccare entro il secondo e il terzo incremento di gittata dell'arma.</p>`,
    'Lead Constitution': `<p>Hai la polvere da sparo nelle vene. Il tuo grado di competenza nei tiri salvezza su Tempra aumenta a maestro. Quando ottieni un successo in un tiro salvezza su Tempra, ottieni invece un successo critico.</p>`,
    'Way of the Spellshot': `<p>Hai appreso i segreti della magia e della tecnologia, fondendole con risultati letali. Combini la conoscenza delle teorie arcane con un forte legame con l'arma che hai scelto, che ti permette di manifestare effetti unici, unendo una micidiale abilità con le armi da fuoco a un repertorio di lancio di incantesimi moderato. Puoi infondere energia nella tua arma ed evocare proiettili dal nulla. Man mano che progredisci, impari infine a far attraversare i muri ai proiettili o perfino a teletrasportarti lungo la traiettoria dei tuoi proiettili. Devi scegliere @UUID[Compendium.pf2e.feats-srd.Item.Spellshot Dedication] come tuo talento di classe di 2° livello.</p>
<p><strong>Prerequisiti</strong> Devi essere un pistolero.</p>
<p><strong>Adattamenti dello Spellshot</strong> Invece di scegliere una Via fra le opzioni elencate nella classe del pistolero, hai la Via dello Spellshot. Essa ha la seguente abilità della Via, ricarica del pistolero e gesta. Ottieni queste capacità agli stessi livelli previsti normalmente dalla classe. Usi l'Intelligenza per la tua CD di classe.</p>
<p><strong>Abilità della Via</strong> Arcano</p>
<p><strong>Ricarica del Pistolero</strong> @UUID[Compendium.pf2e.actionspf2e.Item.Thoughtful Reload]</p>
<p><strong>Gesta</strong> <em>Iniziale</em> @UUID[Compendium.pf2e.actionspf2e.Item.Energy Shot]; <em>Avanzata</em> @UUID[Compendium.pf2e.actionspf2e.Item.Recall Ammunition]; <em>Maggiore</em> @UUID[Compendium.pf2e.actionspf2e.Item.Dispelling Bullet]</p>`,
    'Evasion': `<p>Hai imparato a muoverti rapidamente per evitare esplosioni, soffi di drago e peggio. Il tuo grado di competenza nei tiri salvezza su Riflessi aumenta a maestro. Quando ottieni un successo in un tiro salvezza su Riflessi, ottieni invece un successo critico.</p>`,
    'Way of the Drifter': `<p>Sei un viandante che viaggia di terra in terra con la tua arma da fuoco e un'arma da mischia come compagnia. Forse hai imparato a combattere con lama e pistola come pirata delle Shackles, hai padroneggiato il cannoncino a mano e la katana a Minkai, o ti sei esercitato con un'accetta e una pistola del clan a Dongun Hold. Vinci le battaglie affidandoti alla mobilità e all'uso flessibile delle tue armi.</p>
<p><strong>Ricarica del Pistolero</strong> @UUID[Compendium.pf2e.actionspf2e.Item.Reloading Strike]</p>
<p><strong>Gesta</strong> <em>Iniziale</em> @UUID[Compendium.pf2e.actionspf2e.Item.Into the Fray]; <em>Avanzata</em> @UUID[Compendium.pf2e.actionspf2e.Item.Finish The Job]; <em>Maggiore</em> @UUID[Compendium.pf2e.actionspf2e.Item.Drifter's Wake]</p>
<p><strong>Abilità della Via</strong> Acrobazia</p>`,
    'Way of the Pistolero': `<p>Che tu sia un duellante professionista o un intrattenitore che fa roteare le pistole, hai piedi veloci e mani ancora più veloci che non sembrano mai deluderti, e un ingegno e una lingua altrettanto taglienti con cui punzecchi i tuoi nemici. Potresti lasciare una mano libera o coltivare l'ambidestria per le armi gemelle. In ogni caso, resti abbastanza vicino ai nemici da sfruttare i tuoi riflessi superiori, lasciando però spazio sufficiente per sparare in sicurezza.</p>
<p><strong>Ricarica del Pistolero</strong> @UUID[Compendium.pf2e.actionspf2e.Item.Raconteur's Reload]</p>
<p><strong>Gesta</strong> <em>Iniziale</em> @UUID[Compendium.pf2e.actionspf2e.Item.Ten Paces]; <em>Avanzata</em> @UUID[Compendium.pf2e.actionspf2e.Item.Pistolero's Retort]; <em>Maggiore</em> @UUID[Compendium.pf2e.actionspf2e.Item.Grim Swagger]</p>
<p><strong>Abilità della Via</strong> scegli Inganno o Intimidire</p>`,
    'Way of the Sniper': `<p>Pratichi uno stile di tiro che si basa su una precisione infallibile e sul posizionamento perfetto del tuo primo colpo. Resti nascosto o a distanza, tenendoti fuori dalla mischia e portando ai tuoi nemici una morte invisibile.</p>
<p><strong>Ricarica del Pistolero</strong> @UUID[Compendium.pf2e.actionspf2e.Item.Covered Reload]</p>
<p><strong>Gesta</strong> <em>Iniziale</em> @UUID[Compendium.pf2e.actionspf2e.Item.One Shot, One Kill]; <em>Avanzata</em> @UUID[Compendium.pf2e.actionspf2e.Item.Vital Shot]; <em>Maggiore</em> @UUID[Compendium.pf2e.actionspf2e.Item.Ghost Shot]</p>
<p><strong>Abilità della Via</strong> Furtività</p>`,
    'Way of the Triggerbrand': `<p>Preferisci armi da fuoco che funzionano bene come armi sia nel combattimento in mischia sia in quello a distanza, in particolare quelle che ti permettono di esprimere un po' di stile e di fantasia. Potresti essere un sopravvissuto che ha assemblato la sua arma con i rottami di strada della City of Smog, oppure un nobile possessore di un'arma su commissione di un maestro armaiolo per i duelli tra l'élite di Alkenstar. Ottieni accesso alle armi combinate.</p>
<p><strong>Ricarica del Pistolero</strong> @UUID[Compendium.pf2e.actionspf2e.Item.Touch and Go]</p>
<p><strong>Gesta</strong> <em>Iniziale @UUID[Compendium.pf2e.actionspf2e.Item.Spring the Trap]</em>; <em>Avanzata @UUID[Compendium.pf2e.actionspf2e.Item.Wind Them Up]</em>; <em>Maggiore @UUID[Compendium.pf2e.actionspf2e.Item.Break Them Down]</em></p>
<p><strong>Abilità della Via</strong> Furto</p>`,
    "Way of the Vanguard": `<p>Pratichi uno stile di combattimento unico, nato dagli ingegneri d'assedio nanici, che usa armi pesanti con ampie aree d'attacco per aprire brecce nelle linee nemiche, creare un varco per i tuoi alleati e difendere il territorio conquistato.</p>
<p><strong>Ricarica del Pistolero</strong> @UUID[Compendium.pf2e.actionspf2e.Item.Clear a Path]</p>
<p><strong>Gesta</strong> <em>Iniziale</em> @UUID[Compendium.pf2e.actionspf2e.Item.Living Fortification]; <em>Avanzata</em> @UUID[Compendium.pf2e.actionspf2e.Item.Spinning Crush]; <em>Maggiore</em> @UUID[Compendium.pf2e.actionspf2e.Item.Siegebreaker]</p>
<p><strong>Abilità della Via</strong> Atletica</p>`,
};

/**
 * Nomi ancora da tradurre in questo file. Quando aggiungi una traduzione sopra, RIMUOVI il nome da qui
 * (il test fallisce se un nome e' sia tradotto sia in questa lista, o in nessuna delle due). A fine lavoro la lista e' vuota.
 */
export const GUNSLINGER_PENDING_IT: readonly string[] = [
];

/** Eccezioni motivate ai controlli automatici (numeri, inglese residuo, rapporto di lunghezza) per singolo privilegio. */
export const GUNSLINGER_TEST_EXCEPTIONS: FeatureTestExceptions = {
    'Way of the Triggerbrand': { reason: "Nome proprio di luogo «City of Smog» (Alkenstar) lasciato in originale, come nelle schede dei talenti già tradotte.", english: true },
};

import type { FeatureTestExceptions } from './_types';

/**
 * Privilegi esclusivi della classe Alchemist (i condivisi stanno in _comuni.ts).
 * Chiave = nome EN del privilegio (come in classFeatureNamesIt.ts); valore = descrizione IT con lo stesso HTML/annotazioni Foundry.
 * Regole di stile: README.md di questa cartella; test: src/data/classFeatureDescriptionsIt.test.ts.
 */
export const ALCHEMIST_FEATURE_DESCRIPTIONS_IT: Record<string, string> = {
    'Alchemy': `<p>Comprendi le reazioni fra ogni genere di reagente e puoi preparare oggetti alchemici per soddisfare le tue esigenze. Puoi farlo usando i normali reagenti e l'attività Fabbricare, oppure puoi usare sostanze chimiche appositamente preparate che ti permettono di fabbricare oggetti temporanei in fretta e a costo zero. Col tempo puoi creare sempre più oggetti alchemici gratuitamente e, poiché ciascuno di essi diventa sempre più potente, avanzi enormemente in potere, lasciandoti alle spalle chi non comprende la tua strana scienza.</p>
<p>Ottieni il talento @UUID[Compendium.pf2e.feats-srd.Item.Alchemical Crafting] e puoi identificare automaticamente gli oggetti alchemici di cui possiedi la formula.</p>`,

    'Research Field': `<p>Le tue indagini sulla natura alchemica dell'universo ti hanno portato a concentrarti su un particolare campo di ricerca. Al 1° livello scegli il tuo campo di ricerca. Questa scelta ti dà più formule, un beneficio speciale, altre capacità per le tue fiale versatili e altri benefici man mano che sali di livello.</p>`,

    'Field Discovery': `<p>Impari una scoperta elencata nel tuo campo di ricerca.</p>`,

    'Powerful Alchemy': `<p>Gli oggetti alchemici che infondi sono particolarmente potenti. Quando crei un oggetto alchemico infuso che consente un tiro salvezza, puoi cambiare la sua CD con la tua CD di classe.</p>`,

    'Alchemical Weapon Expertise': `<p>Ti sei allenato a impugnare in modo più efficace le armi che trovi nel tuo laboratorio. I tuoi gradi di competenza nelle armi semplici, nelle bombe alchemiche e negli attacchi senz'armi aumentano a esperto.</p>`,

    'Double Brew': `<p>Conosci le tue formule così bene da poter preparare due oggetti contemporaneamente.</p>
<p>Quando usi l'azione @UUID[Compendium.pf2e.actionspf2e.Item.Quick Alchemy], puoi creare due oggetti. Questi oggetti non devono essere uguali. Se crei due oggetti monouso, devi spendere una fiala versatile per ciascuno.</p>`,

    'Alchemical Expertise': `<p>La pratica costante ha aumentato l'efficacia delle tue miscele. Il tuo grado di competenza nella tua CD di classe da alchimista aumenta a esperto. Inoltre, quando raccogli reagenti durante la modalità esplorazione, puoi recuperare tre fiale anziché due.</p>`,

    'Chemical Hardiness': `<p>Assumere composti alchemici ha rafforzato i tuoi organi. Il tuo grado di competenza nei tiri salvezza su Tempra aumenta a maestro. Quando ottieni un successo in un tiro salvezza su Tempra, ottieni invece un successo critico.</p>`,

    'Advanced Vials': `<p>La tua esperienza ti aiuta a migliorare le tue fiale di campo con un beneficio particolare del tuo campo di ricerca.</p>`,

    'Alchemical Weapon Mastery': `<p>Hai padroneggiato la piena capacità con le tue armi. I tuoi gradi di competenza nelle armi semplici, nelle bombe alchemiche e negli attacchi senz'armi aumentano a maestro.</p>`,

    'Explosion Dodger': `<p>I tuoi esperimenti ti hanno insegnato a gettarti fuori dalla traiettoria di esplosioni improvvise. Il tuo grado di competenza nei tiri salvezza su Riflessi aumenta a maestro. Quando ottieni un successo in un tiro salvezza su Riflessi, ottieni invece un successo critico.</p>`,

    'Abundant Vials': `<p>Sei permanentemente @UUID[Compendium.pf2e.conditionitems.Item.Quickened], e puoi usare l'azione extra solo per usare @UUID[Compendium.pf2e.actionspf2e.Item.Quick Alchemy] per creare una fiala rapida. Con questa azione puoi creare una sola fiala, anche se hai @UUID[Compendium.pf2e.classfeatures.Item.Double Brew]{Doppia Miscela} o una capacità simile.</p>`,

    'Alchemical Mastery': `<p>Le tue miscele sono incredibilmente efficaci. Il tuo grado di competenza nella tua CD di classe da alchimista aumenta a maestro.</p>`,

    'Advanced Alchemy': `<p>Durante i tuoi preparativi giornalieri, dedichi del tempo a creare oggetti alchemici da usare nel corso della giornata.</p>
<p>Per farlo non devi effettuare una prova di Artigianato, puoi usare un kit da alchimista al posto di un laboratorio dell'alchimista e ignori sia il numero di giorni normalmente richiesto per creare gli oggetti sia qualsiasi requisito di materie prime alchemiche.</p>
<p>Puoi Fabbricare un numero di oggetti alchemici pari al massimo a 4 + il tuo modificatore di Intelligenza. Ogni oggetto deve trovarsi nel tuo libro delle formule, avere un livello dell'oggetto pari o inferiore al tuo livello e avere il tratto monouso.</p>
<p>Questi oggetti hanno il tratto infuso e restano potenti per 24 ore o fino ai tuoi successivi preparativi giornalieri, a seconda di quale evento avvenga per primo.</p>`,

    'Bomber': `<p>Sei specializzato in esplosioni e altre reazioni violente.</p>
<p><strong>Formule</strong> Due bombe alchemiche comuni di 1° livello.</p>
<p><strong>Beneficio di Campo</strong> Quando lanci una bomba alchemica con il tratto spargimento, puoi scegliere di infliggere i danni da spargimento solo al tuo bersaglio primario invece che nella consueta area di spargimento.</p>
<p><strong>Fiale di Campo</strong> Quando usi @UUID[Compendium.pf2e.actionspf2e.Item.Strike] con una fiala versatile, puoi scegliere che infligga danni da freddo, elettricità o fuoco invece di danni da acido.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Field Discovery (Bomber)]{Scoperta di Campo} (5°)</strong> Hai calcolato ogni angolazione per massimizzare lo spargimento di una bomba. Quando lanci una bomba alchemica con il tratto spargimento, puoi far sì che infligga danni da spargimento pari al tuo modificatore di Intelligenza (minimo 1) invece dell'ammontare normale.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Advanced Vials (Bomber)]{Fiale Avanzate} (11°)</strong> Puoi mescolare ingredienti speciali nelle tue fiale, come polvere magica o scaglie di minerali preziosi. Quando crei una fiala versatile, puoi scegliere di farla trattare come uno specifico materiale speciale a tua scelta tra adamantio, ferro freddo e argento dell'alba. Se indossi o impugni un oggetto di un diverso materiale prezioso quando crei la fiala, puoi scegliere invece quel materiale.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Greater Field Discovery (Bomber)]{Scoperta di Campo Superiore} (13°)</strong> Puoi aumentare lo spargimento delle tue bombe in modo che danneggi le creature entro 10 ft, oppure entro 15 ft se hai Spargimento Esteso.</p>`,

    'Chirurgeon': `<p>Ti concentri sul curare gli altri con l'alchimia.</p>
<p><strong>Formule</strong> Due elisir alchemici comuni di 1° livello con il tratto guarigione (come @UUID[Compendium.pf2e.equipment-srd.Item.Antidote (Lesser)]{antidoto inferiore}, @UUID[Compendium.pf2e.equipment-srd.Item.Antiplague (Lesser)]{antipeste inferiore} o @UUID[Compendium.pf2e.equipment-srd.Item.Elixir of Life (Minor)]{elisir di vita minore}).</p>
<p><strong>Beneficio di Campo</strong> Puoi usare il tuo grado di competenza in Artigianato per qualsiasi cosa richieda un grado di competenza in Medicina (come i prerequisiti) e usare il tuo modificatore di Artigianato al posto del tuo modificatore di Medicina per tutte le prove di Medicina.</p>
<p><strong>Fiale di Campo</strong> Le tue fiale versatili possono essere usate per curare una creatura vivente di un numero di Punti Ferita pari ai danni iniziali della fiala. Una creatura può bere la fiala per ottenere questo beneficio, oppure puoi lanciare la fiala contro una creatura consenziente entro 20 ft con un'azione Interagire per curarla. In entrambi i casi, una fiala usata in questo modo perde i tratti acido e spargimento e ottiene i tratti coagulante e guarigione, più il tratto elisir se una creatura la beve.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Field Discovery (Chirurgeon)]{Scoperta di Campo} (5°)</strong> I tuoi elisir medicinali sono particolarmente corroboranti. Quando una creatura beve un elisir infuso con il tratto guarigione che hai creato, quella creatura ottiene un numero di Punti Ferita temporanei pari al tuo modificatore di Intelligenza (minimo 0); questi Punti Ferita temporanei durano 1 minuto.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Advanced Vials (Chirurgeon)]{Fiale Avanzate} (11°)</strong> Quando usi una fiala di campo per curare una creatura che ha la metà dei suoi Punti Ferita massimi o meno, il tratto coagulante non si applica a quella guarigione.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Greater Field Discovery (Chirurgeon)]{Scoperta di Campo Superiore} (13°)</strong> Quando usi Alchimia Rapida per creare qualsiasi tipo di elisir di vita, la creatura curata dall'oggetto recupera il massimo di Punti Ferita possibile, invece di tirare per determinare il numero di Punti Ferita recuperati.</p>`,

    'Mutagenist': `<p>Ti concentri su bizzarre trasformazioni mutageniche che sacrificano un aspetto dell'essere fisico o psicologico di una creatura per rafforzarne un altro.</p>
<p><strong>Formule</strong> Due mutageni alchemici comuni di 1° livello.</p>
<p><strong>Beneficio di Campo</strong> Quando usi un mutageno, ottieni un numero di Punti Ferita temporanei pari al tuo modificatore di Intelligenza (minimo 0) più metà del tuo livello. Questi Punti Ferita temporanei durano 1 minuto o fino alla scadenza della durata del mutageno, a seconda di quale evento avvenga per primo. Non puoi ottenere Punti Ferita temporanei bevendo di nuovo un mutageno per 1 minuto.</p>
<p><strong>Fiale di Campo</strong> Puoi bere il contenuto di una delle tue fiale versatili per sopprimere per 1 minuto lo svantaggio che subisci da un mutageno che ti sta attualmente influenzando. Una fiala usata in questo modo perde i tratti acido, bomba e spargimento e ottiene il tratto elisir. Se hai più di uno svantaggio a causa di @UUID[Compendium.pf2e.feats-srd.Item.Combine Elixirs] o di una capacità simile, bere la fiala sopprime uno svantaggio a tua scelta.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Field Discovery (Mutagenist)]{Scoperta di Campo} (5°)</strong> I mutageni che scorrono nel tuo sangue hanno alterato la chimica del tuo corpo. Quando effettui un tiro salvezza su Tempra mentre sei sotto l'effetto di un mutageno e il risultato non ti piace, puoi terminare l'effetto del mutageno per ripetere il tiro salvezza. Questo è un effetto di fortuna.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Advanced Vials (Mutagenist)]{Fiale Avanzate} (11°)</strong> Quando bevi una delle tue fiale di campo, ottieni anche resistenza ai danni fisici per la stessa durata. La resistenza è pari alla metà del tuo livello.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Greater Field Discovery (Mutagenist)]{Scoperta di Campo Superiore} (13°)</strong> Se assumi un altro mutageno mentre sei sotto l'effetto di un mutageno, puoi ottenere contemporaneamente i benefici e gli svantaggi di entrambi, nonostante abbiano entrambi il tratto metamorfosi e normalmente non funzionerebbero insieme. Se vieni sottoposto agli effetti di ulteriori mutageni mentre benefici di due mutageni, perdi il beneficio di uno dei mutageni precedenti a tua scelta, mantenendo però gli svantaggi di tutti i mutageni. Se sei sotto l'effetto di due mutageni e vieni sottoposto a un effetto di metamorfosi che non sia un mutageno, perdi i benefici dei mutageni mantenendo però gli svantaggi di entrambi. Il beneficio della tua fiala di campo si applica a un mutageno a tua scelta.</p>`,

    'Toxicologist': `<p>Ti specializzi in tossine e veleni di ogni tipo.</p>
<p><strong>Formule</strong> Due veleni alchemici comuni di 1° livello.</p>
<p><strong>Beneficio di Campo</strong> Puoi Attivare un veleno da ferimento con una singola azione, purché lo applichi a un'arma che impugni o a un pezzo di munizione che porti con te o che sia caricato in un'arma che impugni. Può trattarsi di un oggetto che stai impugnando, oppure puoi Interagire per estrarre un oggetto idoneo o crearne uno con Alchimia Rapida come parte della singola azione; se puoi creare più di un oggetto con Alchimia Rapida (per esempio con il privilegio di classe Doppia Miscela), puoi comunque Attivarne uno solo. Inoltre, mescoli in modo flessibile composti alchemici acidi e velenosi. I tuoi oggetti infusi con il tratto veleno possono influenzare creature immuni al veleno. Una creatura subisce danni da acido invece che da veleno da tali oggetti se è immune al veleno oppure se ciò le sarebbe più dannoso (a giudizio del GM).</p>
<p><strong>Fiale di Campo</strong> Le tue fiale versatili hanno il tratto veleno e infliggono danni da veleno invece di avere il tratto acido e infliggere danni da acido (anche se il tuo beneficio di campo continua ad applicarsi). Puoi applicare il contenuto di una fiala versatile a un'arma o a un pezzo di munizione come veleno da ferimento. Aggiungi i danni iniziali della fiala versatile al primo Colpo riuscito con quell'arma o munizione. La sostanza diventa inerte alla fine del tuo turno attuale.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Field Discovery (Toxicologist)]{Scoperta di Campo} (5°)</strong> Hai maneggiato abbastanza veleni da diventare insensibile ai loro effetti. Ottieni resistenza al veleno pari alla metà del tuo livello.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Advanced Vials (Toxicologist)]{Fiale Avanzate} (11°)</strong> Quando danneggi una creatura con una fiala versatile che hai usato come veleno da ferimento, quella creatura subisce danni persistenti da veleno pari ai danni da spargimento della fiala, oltre ai danni iniziali.</p>
<p><strong>@UUID[Compendium.pf2e.classfeatures.Item.Greater Field Discovery (Toxicologist)]{Scoperta di Campo Superiore} (13°)</strong> Quando una creatura fallisce il suo tiro salvezza iniziale contro un veleno da ferimento infuso che hai creato, la ferita spruzza veleno su un'altra creatura adiacente a essa. L'attaccante che ha causato la ferita sceglie quale creatura, se ce n'è più di una, e può scegliere di rinunciare a questo effetto. Quella creatura è esposta al veleno. La seconda creatura non diffonde ulteriormente il veleno.</p>`,

    'Perpetual Infusions': `<p>Hai imparato a creare infusi alchemici perpetui che possono fornire una scorta quasi infinita di certi oggetti semplici.</p>
<p>Ottieni la capacità di creare due oggetti alchemici di 1° livello usando @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] senza spendere un lotto di reagenti infusi. Gli oggetti che puoi scegliere dipendono dal tuo campo di ricerca e devono trovarsi nel tuo libro delle formule.</p>
<p>Ogni volta che ottieni un livello, puoi scambiare un numero qualsiasi dei tuoi infusi perpetui con altri infusi idonei.</p>`,

    'Perpetual Perfection': `<p>Hai perfezionato i tuoi infusi perpetui, che ti permettono di usare @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] per creare oggetti ancora più potenti a costo zero. Gli oggetti che puoi scegliere dipendono dal tuo campo di ricerca e devono trovarsi nel tuo libro delle formule.</p>`,

    'Perpetual Potency': `<p>I tuoi infusi perpetui migliorano, permettendoti di usare @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] per creare oggetti più potenti senza alcun costo. Gli oggetti che puoi scegliere dipendono dal tuo campo di ricerca e devono trovarsi nel tuo libro delle formule.</p>`,

    'Advanced Vials (Bomber)': `<p>Puoi mescolare ingredienti speciali nelle tue fiale, come polvere magica o scaglie di minerali preziosi. Quando crei una fiala versatile, puoi scegliere di farla trattare come uno specifico materiale speciale a tua scelta tra adamantio, ferro freddo e argento dell'alba. Se indossi o impugni un oggetto di un diverso materiale prezioso quando crei la fiala, puoi scegliere invece quel materiale.</p>`,

    'Advanced Vials (Chirurgeon)': `<p>Quando usi una fiala di campo per curare una creatura che ha la metà dei suoi Punti Ferita massimi o meno, il tratto coagulante non si applica a quella guarigione.</p>`,

    'Advanced Vials (Mutagenist)': `<p>Quando bevi una delle tue fiale di campo, ottieni anche resistenza ai danni fisici per la stessa durata. La resistenza è pari alla metà del tuo livello.</p>`,

    'Advanced Vials (Toxicologist)': `<p>Quando danneggi una creatura con una fiala versatile che hai usato come veleno da ferimento, quella creatura subisce danni persistenti da veleno pari ai danni da spargimento della fiala, oltre ai danni iniziali.</p>`,

    'Alchemical Alacrity': `<p>La tua dimestichezza nel preparare oggetti è tale da permetterti di crearne tre alla volta. Quando usi l'azione @UUID[Compendium.pf2e.actionspf2e.Item.Quick Alchemy], puoi spendere fino a tre lotti di reagenti infusi per creare fino a tre oggetti alchemici, come descritto in quell'azione. Questi oggetti non devono essere uguali.</p>`,

    'Alchemist Armor Expertise (Level 13)': `<p>Hai imparato a schivare i colpi indossando armature medie, leggere o nessuna armatura. I tuoi gradi di competenza nelle armature medie, nelle armature leggere e nella difesa senza armatura aumentano a esperto.</p>`,

    'Alchemist Armor Mastery (Level 19)': `<p>La tua abilità con le armature leggere e medie migliora, aumentando la tua capacità di schivare i colpi. I tuoi gradi di competenza nelle armature medie, nelle armature leggere e nella difesa senza armatura aumentano a maestro.</p>`,

    'Field Discovery (Bomber)': `<p>Hai calcolato ogni angolazione per massimizzare lo spargimento di una bomba. Quando lanci una bomba alchemica con il tratto spargimento, puoi far sì che infligga danni da spargimento pari al tuo modificatore di Intelligenza (minimo 1) invece dell'ammontare normale.</p>`,

    'Field Discovery (Chirurgeon)': `<p>I tuoi elisir medicinali sono particolarmente corroboranti. Quando una creatura beve un elisir infuso con il tratto guarigione che hai creato, quella creatura ottiene un numero di Punti Ferita temporanei pari al tuo modificatore di Intelligenza (minimo 0); questi Punti Ferita temporanei durano 1 minuto.</p>
<p>@UUID[Compendium.pf2e.feat-effects.Item.Effect: Field Discovery (Chirurgeon)]</p>`,

    'Field Discovery (Mutagenist)': `<p>I mutageni che scorrono nel tuo sangue hanno alterato la chimica del tuo corpo. Quando effettui un tiro salvezza su Tempra mentre sei sotto l'effetto di un mutageno e il risultato non ti piace, puoi terminare l'effetto del mutageno per ripetere il tiro salvezza. Questo è un effetto di fortuna.</p>`,

    'Field Discovery (Toxicologist)': `<p>Hai maneggiato abbastanza veleni da diventare insensibile ai loro effetti. Ottieni resistenza al veleno pari alla metà del tuo livello.</p>`,

    'Formula Book': `<p>Un alchimista conserva formule meticolose per ogni oggetto che può creare. Inizi con un @UUID[Compendium.pf2e.equipment-srd.Item.Formula Book (Blank)]{Libro di Formule} standard gratuito. Il libro delle formule contiene le formule di due oggetti alchemici comuni di 1° livello a tua scelta, oltre a qualsiasi formula ottenuta da @UUID[Compendium.pf2e.feats-srd.Item.Alchemical Crafting] e dal tuo campo di ricerca.</p>
<p>Ogni volta che ottieni un livello, puoi aggiungere al tuo libro delle formule le formule di due oggetti alchemici comuni. Queste nuove formule possono riguardare oggetti di qualsiasi livello tu possa creare. Le impari automaticamente, ma è anche possibile trovare o acquistare formule aggiuntive negli insediamenti o da altri alchimisti, oppure scegliere il talento di abilità @UUID[Compendium.pf2e.feats-srd.Item.Inventor] per poterle inventare.</p>
<p>Come di norma, possedere la formula di base basta per Fabbricare le versioni potenziate dell'oggetto: non devi imparare formule di livello più alto. Ad esempio, se hai la formula di 1° livello dell'elisir di vita minore, puoi creare un elisir di vita minore, inferiore, moderato, superiore, maggiore o supremo, purché soddisfi il livello e gli altri prerequisiti. Gli oggetti con voci di tipo dalle funzioni molto diverse richiedono formule separate, ma la maggior parte degli oggetti alchemici ha una struttura simile all'elisir di vita.</p>`,

    'Greater Field Discovery': `<p>Impari una scoperta incredibile che fa progredire la tua comprensione del tuo campo, come descritto nel tuo campo di ricerca.</p>`,

    'Greater Field Discovery (Bomber)': `<p>Puoi aumentare lo spargimento delle tue bombe in modo che danneggi le creature entro 10 ft, oppure entro 15 ft se hai @UUID[Compendium.pf2e.feats-srd.Item.Expanded Splash].</p>`,

    'Greater Field Discovery (Chirurgeon)': `<p>Quando usi @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] per creare qualsiasi tipo di elisir di vita, la creatura curata dall'oggetto recupera il massimo di Punti Ferita possibile, invece di tirare per determinare il numero di Punti Ferita recuperati.</p>`,

    'Greater Field Discovery (Mutagenist)': `<p>Se assumi un altro mutageno mentre sei sotto l'effetto di un mutageno, puoi ottenere contemporaneamente i benefici e gli svantaggi di entrambi, nonostante abbiano entrambi il tratto metamorfosi e normalmente non funzionerebbero insieme.</p>
<p>Se vieni sottoposto agli effetti di ulteriori mutageni mentre trai beneficio da due mutageni, perdi il beneficio di uno dei mutageni precedenti a tua scelta, mantenendo però gli svantaggi di tutti i mutageni.</p>
<p>Se sei sotto l'effetto di due mutageni e vieni sottoposto a un effetto di metamorfosi che non sia un mutageno, perdi i benefici dei mutageni mantenendo però gli svantaggi di entrambi.</p>
<p>Il beneficio della tua fiala di campo si applica a un mutageno a tua scelta.</p>`,

    'Infused Reagents': `<p>Infondi i reagenti con la tua essenza alchemica, il che ti permette di creare oggetti alchemici a costo zero. Ogni giorno, durante i preparativi giornalieri, ottieni un numero di lotti di reagenti infusi pari al tuo livello + il tuo modificatore di Intelligenza. Puoi usare questi reagenti sia per l'alchimia avanzata sia per l'Alchimia Rapida, descritte di seguito. Insieme, questi reagenti infusi hanno Volume leggero.</p>
<p>Non appena effettui i tuoi successivi preparativi giornalieri, i reagenti infusi dei preparativi del giorno precedente vengono distrutti all'istante e gli effetti non permanenti degli oggetti infusi del giorno precedente terminano immediatamente. Pur essendo oggetti fisici, i reagenti infusi non possono essere duplicati, conservati o creati in alcun modo diverso dai tuoi preparativi giornalieri. Eventuali reagenti artificiali di questo tipo sono privi dell'infusione e inutili per l'alchimia avanzata o l'Alchimia Rapida.</p>`,

    'Perpetual Infusions (Bomber)': `<p>Hai imparato a creare infusi alchemici perpetui che possono fornire una scorta quasi infinita di certi oggetti semplici.</p>
<p>Ottieni la capacità di creare due oggetti alchemici di 1° livello usando @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] senza spendere un lotto di reagenti infusi. Gli oggetti che puoi scegliere dipendono dal tuo campo di ricerca e devono trovarsi nel tuo libro delle formule.</p>
<p>Ogni volta che ottieni un livello, puoi scambiare un numero qualsiasi dei tuoi infusi perpetui con altri infusi idonei.</p>
<hr />
<p>Scegli due bombe di 1° livello.</p>`,

    'Perpetual Infusions (Chirurgeon)': `<p>Hai imparato a creare infusi alchemici perpetui che possono fornire una scorta quasi infinita di certi oggetti semplici.</p>
<p>Ottieni la capacità di creare due oggetti alchemici di 1° livello usando @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] senza spendere un lotto di reagenti infusi. Gli oggetti che puoi scegliere dipendono dal tuo campo di ricerca e devono trovarsi nel tuo libro delle formule.</p>
<p>Ogni volta che ottieni un livello, puoi scambiare un numero qualsiasi dei tuoi infusi perpetui con altri infusi idonei.</p>
<hr />
<p>Scegli due elisir di 1° livello con il tratto guarigione. Se una creatura recupera Punti Ferita da un infuso perpetuo, quella creatura è temporaneamente immune al recupero di Punti Ferita dagli infusi perpetui successivi per 10 minuti (ma non è immune agli altri effetti di quegli infusi).</p>`,

    'Perpetual Infusions (Mutagenist)': `<p>Hai imparato a creare infusi alchemici perpetui che possono fornire una scorta quasi infinita di certi oggetti semplici.</p>
<p>Ottieni la capacità di creare due oggetti alchemici di 1° livello usando @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] senza spendere un lotto di reagenti infusi. Gli oggetti che puoi scegliere dipendono dal tuo campo di ricerca e devono trovarsi nel tuo libro delle formule.</p>
<p>Ogni volta che ottieni un livello, puoi scambiare un numero qualsiasi dei tuoi infusi perpetui con altri infusi idonei.</p>
<hr />
<p>Scegli due mutageni di 1° livello.</p>`,

    'Perpetual Infusions (Toxicologist)': `<p>Hai imparato a creare infusi alchemici perpetui che possono fornire una scorta quasi infinita di certi oggetti semplici.</p>
<p>Ottieni la capacità di creare due oggetti alchemici di 1° livello usando @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] senza spendere un lotto di reagenti infusi. Gli oggetti che puoi scegliere dipendono dal tuo campo di ricerca e devono trovarsi nel tuo libro delle formule.</p>
<p>Ogni volta che ottieni un livello, puoi scambiare un numero qualsiasi dei tuoi infusi perpetui con altri infusi idonei.</p>
<hr />
<p>Scegli due veleni alchemici comuni di 1° livello.</p>`,

    'Perpetual Perfection (Bomber)': `<p>Hai perfezionato i tuoi infusi perpetui, che ti permettono di usare @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] per creare oggetti ancora più potenti a costo zero. Gli oggetti che puoi scegliere dipendono dal tuo campo di ricerca e devono trovarsi nel tuo libro delle formule.</p>
<p>Scegli due bombe di 11° livello o inferiore.</p>`,

    'Perpetual Perfection (Chirurgeon)': `<p>Hai perfezionato i tuoi infusi perpetui, che ti permettono di usare @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] per creare oggetti ancora più potenti a costo zero. Gli oggetti che puoi scegliere dipendono dal tuo campo di ricerca e devono trovarsi nel tuo libro delle formule.</p>
<p>Scegli due elisir di 11° livello o inferiore con il tratto guarigione.</p>`,

    'Perpetual Perfection (Mutagenist)': `<p>Hai perfezionato i tuoi infusi perpetui, che ti permettono di usare @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] per creare oggetti ancora più potenti a costo zero. Gli oggetti che puoi scegliere dipendono dal tuo campo di ricerca e devono trovarsi nel tuo libro delle formule.</p>
<p>Scegli due mutageni di 11° livello o inferiore.</p>`,

    'Perpetual Perfection (Toxicologist)': `<p>Hai perfezionato i tuoi infusi perpetui, che ti permettono di usare @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] per creare oggetti ancora più potenti a costo zero. Gli oggetti che puoi scegliere dipendono dal tuo campo di ricerca e devono trovarsi nel tuo libro delle formule.</p>
<p>Scegli due veleni alchemici comuni di 11° livello o inferiore.</p>`,

    'Perpetual Potency (Bomber)': `<p>I tuoi infusi perpetui migliorano, permettendoti di usare @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] per creare oggetti più potenti senza alcun costo. Gli oggetti che puoi scegliere dipendono dal tuo campo di ricerca e devono trovarsi nel tuo libro delle formule.</p>
<p>Scegli due bombe di 3° livello o inferiore.</p>`,

    'Perpetual Potency (Chirurgeon)': `<p>I tuoi infusi perpetui migliorano, permettendoti di usare @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] per creare oggetti più potenti senza alcun costo. Gli oggetti che puoi scegliere dipendono dal tuo campo di ricerca e devono trovarsi nel tuo libro delle formule.</p>
<p>Scegli due elisir di 6° livello o inferiore con il tratto guarigione.</p>`,

    'Perpetual Potency (Mutagenist)': `<p>I tuoi infusi perpetui migliorano, permettendoti di usare @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] per creare oggetti più potenti senza alcun costo. Gli oggetti che puoi scegliere dipendono dal tuo campo di ricerca e devono trovarsi nel tuo libro delle formule.</p>
<p>Scegli due mutageni di 3° livello o inferiore</p>`,

    'Perpetual Potency (Toxicologist)': `<p>I tuoi infusi perpetui migliorano, permettendoti di usare @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] per creare oggetti più potenti senza alcun costo. Gli oggetti che puoi scegliere dipendono dal tuo campo di ricerca e devono trovarsi nel tuo libro delle formule.</p>
<p>Scegli due veleni alchemici comuni di 5° livello o inferiore.</p>`,

    'Quick Alchemy': `<p>Ottieni l'azione @UUID[Compendium.pf2e.actionspf2e.Item.Quick Alchemy] per creare al volo gli oggetti di cui hai bisogno.</p>`,

    'Versatile Vials': `<p>Sai preparare sostanze chimiche ad azione rapida in fiale versatili, oggetti speciali che possono essere usati come bombe e trasformati in altri oggetti alchemici introducendo reagenti speciali. Durante i preparativi giornalieri puoi creare un numero di fiale versatili fino a 2 + il tuo modificatore di Intelligenza, che è anche il tuo numero massimo di fiale. Se sei al di sotto del tuo massimo, puoi raccogliere reagenti dall'ambiente che ti circonda. Per ogni 10 minuti che trascorri in modalità esplorazione, recuperi 2 fiale; questo non ti impedisce di partecipare ad altre attività di esplorazione.</p>
<p>Le fiale versatili sono oggetti infusi e vengono distrutte se non usate entro i tuoi successivi preparativi giornalieri. Una fiala che crei è sempre del tipo più alto che potresti Fabbricare. Vedi il riquadro per le statistiche sull'uso di una fiala versatile come bomba. Puoi anche usare le fiale per @UUID[Compendium.pf2e.classfeatures.Item.Quick Alchemy] e il tuo campo di ricerca può aggiungere modi di usare una fiala.</p>
<p>Puoi conservare tutte le tue fiale versatili nel tuo @UUID[Compendium.pf2e.equipment-srd.Item.Alchemist's Toolkit], senza aumentarne il Volume. Pur essendo oggetti fisici, le fiale versatili non possono essere duplicate né conservate in alcun modo.</p>`,
};

/**
 * Nomi ancora da tradurre in questo file. Quando aggiungi una traduzione sopra, RIMUOVI il nome da qui
 * (il test fallisce se un nome e' sia tradotto sia in questa lista, o in nessuna delle due). A fine lavoro la lista e' vuota.
 */
export const ALCHEMIST_PENDING_IT: readonly string[] = [];

/** Eccezioni motivate ai controlli automatici (numeri, inglese residuo, rapporto di lunghezza) per singolo privilegio. */
export const ALCHEMIST_TEST_EXCEPTIONS: FeatureTestExceptions = {};

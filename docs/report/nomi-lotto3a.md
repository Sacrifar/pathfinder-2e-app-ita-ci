# Nomi italiani ufficiali, lotto 3a: stirpi, background, archetipi, classi (applicazione)

Applica i gruppi 1, 2, 4 e 5 della tabella in [nomi-lotto3.md](nomi-lotto3.md) (inglese, nome precedente, nome della wiki). I gruppi 3 (tratti) e 6 (termini del personaggio) sono il lotto 3b.

Qui ci sono solo le cose che la tabella non dice: i nomi applicati con una forma diversa, le voci cambiate di conseguenza, le scelte nelle frasi e i dubbi.

## Quanto è cambiato

| Gruppo | Nomi della tabella | di cui nei JSON i18n | Descrizioni nei JSON i18n |
|---|---|---|---|
| 1. Stirpi, lignaggi, talenti di stirpe | 225 | 4 | 21 |
| 2. Background | 7 | 1 | 0 |
| 4. Archetipi e Dedizioni | 126 | 126 | 9 |
| 5. Classi | 375 | 158 | 88 |
| Collisioni | 8 | 6 | 9 |
| Nomi derivati | 79 | 48 | 0 |

Gli altri nomi stanno nelle tabelle dei sorgenti (`translations.ts`, `classFeatureNamesIt.ts`, `classSpecializations.ts`, `effectNamesIt.ts` e simili).

Le descrizioni della colonna sono quelle cambiate dallo script. Le altre vengono dalla rilettura e dalle correzioni a mano. In tutto, rispetto al commit di partenza, nei JSON i18n cambiano 346 nomi e 308 testi (di cui 99 di creature); in più circa 415 righe di `translations.ts` e 124 di `it.ts`.

## Nomi applicati con una forma diversa dalla tabella

| Inglese | Wiki | Nell'app | Perché |
|---|---|---|---|
| Ley Line Conduit | Attingere alle Linee Temporanee | Attingere alle Linee Ley | La wiki sembra sbagliare: il testo inglese parla di linee ley |
| Bonded Focus | Localizzazione Legata | Focalizzazione Legata | Decisione del coordinatore |
| Tree Climber, Project Persona, Irrepressible, Trample | senza qualificatore | (Elfo), (Gnomo), (Halfling), (Centauro) | Stesso nome di un'altra voce |
| Certain Strike | Colpo Sicuro | Colpo Sicuro (Guerriero) | Sure Strike è l'incantesimo |
| Monstrosity Shape | Forma Mostruosa | Forma Mostruosa (Druido) | Monstrosity Form è l'incantesimo |
| Predictive / Implausible Purchase, Ricochet Stance (Rogue) | senza qualificatore | (Canaglia) | L'inglese ha il qualificatore |
| Ricochet Stance, Improved Twin Riposte, Dueling Dance (Fighter) | senza qualificatore | (Guerriero) | Come sopra |
| Mature Animal Companion, Improved Twin Riposte, Master Spotter | senza qualificatore | (Druido), (Ranger) | Come sopra |
| Bear Hug (Werecreature) | Stritolamento dell'Orso | Stritolamento dell'Orso (Mannaro) | L'archetipo ora è «Mannaro» |

## Collisioni

| Inglese | Prima | Ora |
|---|---|---|
| Scoundrel (racket, e tratto di Curtain Call) | Canaglia | Furfante |
| Rogue (classe) | Ladro | Canaglia |
| Thief (racket) | Ladro | Ladro (resta) |
| Rascal (stile dello Spadaccino) | Furfante | Briccone |
| Flurry (vantaggio del ranger) | Fitta | Raffica |
| volley (tratto, anticipato dal lotto 3b) | Raffica | Parabola |
| Lock On | Aggancio | Agganciare il Bersaglio |
| Friendly Toss | Lancio Amichevole | Lancio tra Amici |
| Take Wing | Prendere il Volo | Levarsi in Volo |
| Farmsteader | Contadino | Fattore |
| Beast Lord (archetipo) | Signore delle Bestie | Sovrano delle Bestie |
| Guarded Advance | Avanzata Protetta | Avanzata Guardinga |
| Anointed Ground | Terreno Consacrato | Suolo Consacrato |

Le voci «Prodezza» e «Tradizione» del lotto 2 e «Weapon Mastery» condiviso restano come sono.

## Nomi derivati (79)

Sono voci che la wiki non ha, ma che contengono un nome cambiato: le Dottrine del Chierico (Ecclesiastico, Soldato della Fede), «Cacciatore Superbo (Raffica / Astuzia Superiore / Precisione)», i nomi con Beastmaster (Legame, Richiamo, Trance, Sigillo, Compagno … del Signore delle Bestie), «Branco del Sovrano delle Bestie», «Famiglio Spirituale (Fattucchiere)», «Lezioni del Fattucchiere», «Patrono del Fattucchiere», «Finta del Furfante», «Doppio Negare Vantaggio», «Goblin Ancora Più Indistruttibile», «Scaricare Famiglio», «Attacco in Branco Superiore», «Avanzata nel Bosco Superiore» e simili.

## Nomi dell'editore italiano (utente 2026-12-23)

Dove la wiki non ha il nome si usa quello pubblicato dall'editore; se si contraddicono vince la wiki. Fonti ed elenco completo in [nomi-lotto3-altre-fonti.md](nomi-lotto3-altre-fonti.md). La traduzione per Foundry e i termini dell'anteprima restano fuori.

Nei JSON i18n cambiano altri 57 nomi e 159 testi; il resto è in `it.ts`, `translations.ts`, nelle tabelle dei privilegi e nelle finestre di classe.

| Gruppo | Inglese | Prima | Ora |
|---|---|---|---|
| Classi | Summoner | Evocatore | Convocatore |
| Classi | Gunslinger | Pistolero | Tiratore |
| Classi | Bloodline | Stirpe Magica | Linea di Sangue |
| Classi | Bloodline: Undead | Stirpe: Non Morto | Linea di Sangue: Non Morta |
| Classi | Sorcerer Spellcasting | Incantesimi dello Stregone | Lanciare Incantesimi da Stregone |
| Background | Corpse Stitcher | Cucitore di Cadaveri | Ricucitore |
| Background | Ex-Con Token Guard | Ex Detenuto Guardiano del Gettone | Guardia Simbolica Ex-Detenuto |
| Background | Ex-Mendevian Crusader | Crociato Ex Mendevano | Ex Crociato Mendeviano |
| Background | Food Trader | Commerciante di Cibo | Venditore di Cibo |
| Background | Godless Graycloak | Mantello Grigio Senzadio | Mantello Grigio Ateo |
| Background | Grizzled Muckrucker | Giornalista Scandalistico Brizzolato | Increspatore di Fango Veterano |
| Background | Harbor Guard Moonlighter | Guardia Portuale a tempo parziale | Guardia del Porto con Secondo Lavoro |
| Background | Money Counter | Contatore di Denaro | Contamonete |
| Background | Northland Forager | Raccoglitore Nordico | Foraggiere delle Terre del Nord |
| Background | Political Scion | Rampollo Politico | Rampollo di Famiglia Politicamente Attiva |
| Background | Post Guard of All Trades | Guardia Postale Tuttofare | Guardia della Postierla dalle Mille Risorse |
| Background | Propaganda Promoter | Promotore di Propaganda | Propagandista |
| Background | Sally Guard Neophyte | Neofita della Guardia Sally | Neofita della Guardia della Sortita |
| Background | Sleepless Suns Star | Stella dei Soli Insonni | Astro dei Soli Intramontabili |
| Background | Songsinger in Training | Cantore in Addestramento | Cantabrani in Addestramento |
| Background | Undercover Lotus Guard | Guardia del Loto Sotto Copertura | Guardia del Loto in Incognito |
| Mostri | Treerazer | Treerazer | Fitànatos |
| Mostri | Zombie Shambler | Zombie Barcollante | Zombi Malfermo |
| Mostri | Homunculus | Homunculus | Omuncolo |
| Mostri | Brine Shark | Squalo di Salamoia | Squalo di Salsedine |
| Mostri | Vampire Bat Swarm | Sciame di Pipistrelli Vampiro | Sciame di Pipistrelli Vampiri |

Voci cambiate di conseguenza:

- I nomi composti: Dedizione, Precauzione, Aspetto e Incantesimi del Convocatore, Convocatore Maestro; Dedizione, Esperienza, Precisione, Ricarica, Leggenda e Via del Tiratore; le altre 17 linee di sangue, tutte al femminile (Angelica, Demoniaca, Draconica…); «Linea di Sangue Avanzata / Superiore». I prerequisiti con bloodline passano da «lignaggio» a «linea di sangue».
- I tratti summoner e gunslinger, anticipati dal lotto 3b per non avere due nomi della stessa classe.
- Le varianti dei cinque mostri (Cucciolo di Squalo di Salsedine, Zombi Malfermo Inarrestabile, Omuncolo Vincolato all'Anima, Veleno di Omuncolo, Progenie di Spore di Fitànatos…) e Fitànatos come divinità e come Sapienza.
- Le guardie nominate nei testi dei background (Guardia del Porto, della Postierla, della Sortita, Guardia Simbolica) e i Soli Intramontabili.

Restano, dopo aver letto l'inglese: «evocatore» e «pistolero» come parole comuni o in altri nomi (Evocatore Animale, Evocatore di Cadaveri, Reietto Evocatore d'Ombre, Via / Sfida / Replica del Pistolero, Pistoleri Dorati, Pistolero Drow); «lignaggio» per lineage; «stirpe» per ancestry e per le famiglie.

Collisioni: i nomi con «Tiratore» già usati (Tiratore Scelto, Vantaggio del Tiratore, Bandoliera del Tiratore, Dedizione del Tiratore Inatteso) sono tutti diversi dai nuovi; «Convocatore» non era usato.

## Come sono state cambiate le frasi

- **Ladro**: ogni occorrenza è stata divisa leggendo l'inglese. Classe = Canaglia, racket = Ladro. I ladri come persone (nelle creature e nel folklore) restano ladri.
- **Fattucchiere**: articoli, aggettivi e participi al maschile nei testi della classe. Le streghe del folklore (Mosquito Witch, Ice-Witch dell'Irrisen, Lucky Kitchen Witch) restano streghe.
- **hex** = «fattura»; hex cantrip = «trucchetto fattura»; Hex Spells = «Incantesimi di Fattura».
- **divine font** = «sorgente divina», anche nelle frasi; healing / harmful font = «sorgente curativa / dannosa». Deific Font (altra voce) resta «Fonte Divina».
- **mature** = «adulto», come termine e come stadio del compagno animale.
- **favored terrain / prey** = «terreno prescelto», «preda prescelta».
- **primal** resta «primordiale»; «Primevo/a» compare solo nei nomi propri letti sulla wiki.
- Restano con le parole comuni: «terreno sacro», «arma avvelenata», «senso magico» (il senso), «risata sguaiata».

## Problemi di codice emersi e corretti

- `localizeArchetypeName` toglieva male l'articolo: da «Dedizione della Canaglia» ricavava «la Canaglia» e da «Dedizione dello Stregone» «lo Stregone». Corretto in `src/utils/archetypeDedication.ts`, con test.
- La Sapienza «Mimo Selvaggio» può essere salvata nelle schede con il nome vecchio: `FORMER_LORE_SUBTYPES_IT` la riconosce ancora, con test.
- Alcune etichette dell'app usavano una terza forma, diversa sia dal nome vecchio sia dal nuovo (per esempio «Percorso Senza Ostacoli», «Vantaggio Multiplo», «Attaccante del Terrore», «Batito della Gru»): ora hanno il nome del catalogo.

## Guardie

- Regola nuova `classi-archetipi-nomi-precedenti` in `src/i18n/glossario-vietati.json`: vieta i nomi vecchi non ambigui.
- Regola nuova `editore-nomi-precedenti`: fa lo stesso per i nomi sostituiti da quelli dell'editore.
- `azioni-talenti-nomi-precedenti` non colpisce più «Gettare a Terra», ora nome ufficiale di Slam Down; `fata-sostantivo` ammette «Emulo dei Fatati» (Fey Caller).
- Tolta dai doppioni ammessi «Spinta Potente»: Powerful Shove ora è «Spinta Poderosa».

## Dubbi e scelte da confermare

1. I tratti rogue, witch, changeling, nephilim, hex e volley sono stati anticipati dal lotto 3b, per non avere due nomi per la stessa cosa.
2. Ley Line Conduit con «linee ley» invece di «Linee Temporanee».
3. «Trucchetto fattura» e «Incantesimi di Fattura»: rese nostre, la wiki dà solo «Fatture».
4. «Canaglia (Picchiatore)» e simili nei prerequisiti, con il racket fra parentesi.
5. I retaggi con «Prole…» sono al singolare; Moon May e Snow May restano «Maggio …», come le altre voci della stessa famiglia.
6. «Warden Spells» resta «Incantesimi del Custode», mentre altri nomi con Warden sono «del Guardiano».
7. School of the Reclamation: nell'app convivono «Riconquista» (`wizardArcaneSchool.ts`) e «Rivendicazione» (`classSpecializations.ts`), già da prima di questo lotto; la wiki non ha la voce.
8. Per le altre classi (Oracolo, Stregone, Magus, Animista e simili) i talenti «Basic / Expert / Master … Spellcasting» restano «Lancio di Incantesimi …», mentre per le classi della wiki sono «Novizio di Incantesimi da …». La wiki non li ha.
9. «Linea di Sangue: X» al femminile per tutte e 18: l'editore dà solo «Non Morta».
10. «Via del Pistolero» (Way of the Pistolero), con la sua Sfida e la sua Replica, resta: è una via del Tiratore, non la classe.
11. Guardia del Porto supera la scelta precedente dell'utente («Guardia Portuale»), perché viene dopo.
12. Il mostro Sleepless Sun Veteran resta «Veterano dei Soli Insonni», perché gli altri mostri non cambiano: l'organizzazione ha quindi due nomi. Lo stesso vale per Mummy Shambler («Mummia Barcollante») e per lo «Zombie» generico accanto a «Zombi Malfermo».
13. L'azione Hunt the Razer's Pawn resta «Cacciare la Pedina di Razer»: allude a Treerazer, ora Fitànatos.
14. L'editore ha anche Ancestral Memories = «Ricordi Ancestrali» (app: «Memorie Ancestrali»). È un incantesimo, fuori dai gruppi di questo lotto: non applicato.
15. Un collegamento chiama Beast Gunner «Pistolero delle Bestie», mentre l'archetipo è «Cannoniere Bestiale»: corretto nel correttivo qui sotto.

## Correttivo (2026-12-23)

Chiude i 15 rilievi della revisione e il rosso della CI. Per ogni famiglia sono state cercate tutte le occorrenze nei dati e nel codice, non solo gli id segnalati.

| Rilievo | Esito | Altre occorrenze corrette |
|---|---|---|
| 1. Tabella interna dei background | «Combattente», «Teppistello» | Lo stesso difetto (tabella interna che vince sul catalogo) era nei moduli di Guardiano, Campione (aure, benedizioni, reazioni), Animista (incantesimi delle apparizioni), Druido, Guerriero, Magus, Psichico, Fattucchiere, Monaco, Alchimista, Chierico e nella Scurovisione del famiglio |
| 2. Terreno prescelto | Fatto | |
| 3. hex = fattura | Fatto | |
| 4. bloodline = linea di sangue | Fatto | |
| 5. Beast Lord / Beastmaster | «Sovrano delle Bestie» / «Signore delle Bestie» | |
| 6. Sigillo del Signore delle Bestie | Fatto | Titoli dei test e note dei personaggi di prova |
| 7. Fattucchieri e canaglie nei testi delle creature | Fatto, con il genere del PNG dove il testo lo indica | Le schede di siabrae, Juspix Rammel, Augusta Wormwood, Ayavah e Champion of Deskari; alcuni oggetti e un background che parlano di fattucchiere e canaglie |
| 8. Lignaggi | Fatto | Tesmofori, Prescelti dalle Muse, Figlio della Fossa, Progenie Infernale, goblin indistruttibili, simbionti corallini |
| 9. Etichette d'archetipo | Fatto | Circa 45 etichette allineate al nome della Dedizione, con le frasi dello stesso archetipo |
| 10. Privilegi nelle frasi | Fatto | «Specializzazione con le Armi» in tutti i talenti e nei privilegi; «congrega» per coven |
| 11. Gunslinger e gunwitch | «tiratori» in Awakened Adamantine Shot e Phenom's Verve (`J3gd5vhcxwFbpCXe`, `4YqmeJQwnrG1Lg07`), «pistoleri» in `ty9LXqqYAnlsTh46` e `pErNGR7u7SJDq1o0`, dove è la parola comune; gunwitch = «strega pistolera» | |
| 12. Racket | Fatto | |
| 13. mature = adulto | Fatto | |
| 14. werecreature = mannaro | Fatto | Tre armi Moonlit e la Dedizione. «Contro i mutaforma» della Bomba Vera Forma resta: l'inglese è shapechanger |
| 15. Coerenza | «Lanciare Incantesimi da …» per tutte le classi, «Focalizzazione» e «Apertura della Linea di Sangue», «Sorgente Curativa» | «Lezione base», «Elisir di Vita» |
| CI, `backgroundHeritage` | Changeling e Nephilim dichiarati in `backgroundHeritage.known.ts` come nomi ufficiali uguali all'inglese | |

Gunwitch: la decisione era «fattucchiere pistolero» salvo un nome già presente nell'app. C'era: «strega pistolera» è il nome del mostro (`creatures-summon.json`) e la voce del glossario.

Guardie nuove:

- `lotto3a-forme-precedenti` in `glossario-vietati.json`: vieta le forme vecchie trovate qui, anche nelle etichette dei collegamenti.
- `nomiModaliParita.test.ts`, «nomi delle tabelle interne = nomi del catalogo»: confronta ogni coppia `name` / `nameIt` di `src/utils` e `src/data` con talenti, incantesimi e azioni. Vede solo le coppie scritte una accanto all'altra; gli omonimi veri sono elencati nel test. Una seconda prova confronta i background come li dà il caricatore (rilievo 1).

Rimandi e cose lasciate:

- **Bane (lotto 4)**: il talento resta «Anatema Eterno», l'incantesimo è ancora «Flagello» e va allineato.
- Archetipo Ghost: tratto, modale ed etichetta dicono «Fantasma», la Dedizione «dello Spettro». Il nome giusto non è certo: da decidere.
- Lawbringer Warpriest e Pitborn Adept: i testi seguono il nome del mostro, che non cambia. Lo stesso vale per «licantropi» e «gnomi umbrali» nelle creature.
- Azioni con «Postura» (Claw Stance, Talon Stance e altre): il glossario vuole «Posizione». Sono di prima e fuori dai gruppi di questo lotto.
- Etichette fuori dagli archetipi ancora diverse dal nome della voce: Titan's Breaker (Spezzatitani), Gleaming Blade (Lama Scintillante), Starshot (Tiro Stellare), Serum of Sex Shift (Siero di Mutamento di Sesso), Field Discovery (Scoperta di Campo Superiore), Underwater Marauder (Predone Subacqueo), Water Sprint (Scatto sull'Acqua), Panache («Baldanza» in `DY6pNO3GzHeKSxmQ`), Ray of Frost nel Bastone Boreale (Raggio di Gelo).
- Il dubbio 8 (talenti «Basic / Expert / Master … Spellcasting») resta aperto: riguarda i talenti, non i privilegi.
- Wizard Spellcasting resta «Lanciare Incantesimi Arcani», unica eccezione a «Lanciare Incantesimi da …» del punto 15: è il nome della wiki ([nomi-lotto3.md](nomi-lotto3.md)), che vince.
- **Lotto 3b**: «Lancio di Incantesimi Arcani per il mago» in Flexible Spell Preparation (`_comuni.ts`) va allineato al nome del privilegio; `glossarioVietati.test.ts` deve leggere anche `rollAtomWordsIt*.ts`, dove stava il difetto del punto 6.

## Non controllato

- Suite completa, banco, `*.cert.test.ts` e revisione: li lancia il coordinatore.
- L'aspetto nel browser: alcuni nomi sono più lunghi dei precedenti.
- Titoli dei test, commenti e nomi dei personaggi di prova possono avere ancora i nomi vecchi (Ladro, Strega, Fitta, Evocatore, Pistolero). Lo stesso vale per le etichette di `src/icons/names.ts`, che non vanno a schermo.
- Lo script usato per la sostituzione non è versionato.

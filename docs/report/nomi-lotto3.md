# Nomi italiani ufficiali, lotto 3: stirpi, background, tratti, archetipi, classi (tabella)

Solo confronto: **nessun testo dell'app è cambiato**. Fonte: wiki `pfr.altervista.org`, letta il 2026-12-22. Presi solo i nomi.

## Come leggere la tabella

- Ogni gruppo ha le voci `diverso` in tabella (inglese, oggi nell'app, wiki, prova) e le voci `uguale` in elenco compatto («inglese = italiano»).
- **Stato**: `uguale`, `diverso`, `dubbio` (abbinamento non certo), `assente dalla wiki` (l'app ha la voce, la wiki no: il nome attuale resta). Le maiuscole non contano. Il qualificatore fra parentesi dell'app («(Ladro)», «(Ramingo)») non conta come differenza.
- **Prova**: `F` = la wiki scrive il nome inglese; `Ln` = coincidono livello `n` in Foundry, tratti, prerequisiti ed effetto. Dove la prova è la stessa per tutta la tabella è scritta sopra.

## Conteggi

| Gruppo | uguale | diverso | dubbio | assente dalla wiki |
|---|---|---|---|---|
| 1. Stirpi, lignaggi, talenti di stirpe | 178 | 225 | 0 | 279 lignaggi, 1385 talenti |
| 2. Background | 33 | 7 | 0 | 507 |
| 3. Tratti | 157 | 48 | 0 | 236 (193 usati nei dati) |
| 4. Archetipi e Dedizioni | 53 | 125 | 1 | 2031 talenti |
| 5. Classi | 301 | 375 | 1 | 14 classi, 1772 talenti |
| 6. Termini del personaggio | 30 | 27 | 0 | non contati (pagina `Glossario` vuota) |
| **Totale** | **752** | **807** | **2** | |

I nomi assenti sono stati poi cercati in altre fonti: esito in [nomi-lotto3-altre-fonti.md](nomi-lotto3-altre-fonti.md). Lì il conteggio delle classi è corretto (21 senza pagina, non 14) e quello dei talenti di classe è 1773.

Gli assenti vengono quasi tutti da manuali che la wiki non copre. Nei due manuali coperti (Player Core e L'Ululato della Natura) mancano solo Dance Underfoot (halfling, livello 9) e Resurrectionist (chierico, livello 16).

## Stima dei testi toccati

Metodo: voci distinte di `src/data/i18n` (65.812) in cui l'inglese contiene il nome inglese e l'italiano contiene il nome attuale. È una stima per eccesso per i nomi che sono anche parole comuni, quindi c'è anche il valore al netto di questi.

| Gruppo | Voci di testo | Al netto delle parole comuni | Nota |
|---|---|---|---|
| 1. Stirpi | 232 | circa 60 | tolti Called («chiamato») e Trample («calpestare») |
| 2. Background | 162 | circa 6 | tolto Warrior: «Guerriero» è quasi sempre la classe |
| 3. Tratti | circa 3270 | | primal da solo 1550, fey 426, fiend 387, splash 323, unholy 266 |
| 4. Archetipi | 144 | 144 | |
| 5. Classi | 473, più 139 per Rogue e Witch | circa 365 | «ladro» 41 voci, «strega» 139 |
| 6. Termini | circa 5350 | | rank 2317, status bonus 1131, counteract 732, attribute 589, status penalty 500, Bulk 407 |

I gruppi 3 e 6 insieme toccano circa 7900 voci, più le chiavi di `it.ts`: rango 107, caratteristica 53, bonus di stato 30, retaggio 26, fonte 24, controbilanciare 23, maleficio 21, ingombro 19. A questi numeri si aggiungono i nomi stessi (una voce per riga `diverso`), le guardie e i test.

## Collisioni

### Scambi da fare in un colpo solo

| Voci | Problema | Proposta |
|---|---|---|
| heritage, lineage | Oggi heritage = Retaggio e lineage = Lignaggio; la wiki li **scambia** (heritage = Lignaggio, lineage = Retaggio) | Un solo passaggio con segnaposto, mai due sostituzioni di seguito |
| Rogue, Scoundrel, Thief | La classe diventa «Canaglia», nome attuale del racket Scoundrel; il racket Thief resta «Ladro», nome attuale della classe | Prima Scoundrel = Furfante, poi Rogue = Canaglia; le occorrenze di «Ladro» si dividono a mano fra classe e racket |
| Rascal (stile dello Spadaccino) | È già «Furfante», nome nuovo di Scoundrel | Rascal = «Briccone» (libero) |
| Flurry, volley | «Raffica» oggi è il tratto volley, poi il vantaggio del ranger | Prima volley = Parabola, poi Flurry = Raffica |
| backswing, recovery | Tutti e due «Recupero» fra i tratti | recovery (3 usi) = «Ripresa» |
| focus, focused | Tutti e due «Focalizzato» fra i tratti | focused (46 usi, oggetti) = «Focalizzante» |
| spell rank, proficiency rank | Tutti e due «grado» | Accettabile: la wiki fa così e il contesto distingue («incantesimo di 2° grado», «grado di competenza»). Va cambiata la riga del glossario che vieta «grado» per gli incantesimi |
| Warrior (background), Fighter, musa del bardo | Il background diventa «Combattente», come la musa Warrior | Nessun conflitto vero: sono elenchi diversi e lo stesso inglese |
| Warden, Guardian | «Guardiano» è già la classe Guardian; ora vale anche per i nomi con Warden | Accettabile: in parte è già così (Warden's Step, Warden's Focus) |

### Nome nuovo già usato da un'altra voce che non cambia

| Voce | Nome nuovo | Chi lo usa già | Proposta |
|---|---|---|---|
| Project Persona (gnomo) | Proiettare Immagine | Project Image (incantesimo) | «Proiettare Immagine (Gnomo)» |
| Cling (goblin) | Aggancio | Lock On (Inventore) | Lock On = «Agganciare il Bersaglio» |
| Friendly Fling (minotauro) | Lancio Amichevole | Friendly Toss (Barbaro) | Friendly Toss = «Lancio tra Amici» |
| Take Flight (animale risvegliato) | Prendere il Volo | Take Wing (draghetto) | Take Wing = «Levarsi in Volo» |
| Trample (centauro) | Travolgere | Run Over (azione) | «Travolgere (Centauro)» |
| Farmhand (background) | Contadino | Farmsteader (background) | Farmsteader = «Fattore» |
| Beastmaster Dedication | Dedizione del Signore delle Bestie | Beast Lord Dedication | Beast Lord = «Sovrano delle Bestie» |
| Shielded Stride (guerriero) | Avanzata Protetta | Guarded Advance (Guardiano) | Guarded Advance = «Avanzata Guardinga» |
| Certain Strike (guerriero) | Colpo Sicuro | Sure Strike (incantesimo) | «Colpo Sicuro (Guerriero)» |
| Sacred Ground (chierico) | Terreno Consacrato | Anointed Ground (incantesimo) | Anointed Ground = «Suolo Consacrato» |
| Monstrosity Shape (druido) | Forma Mostruosa | Monstrosity Form (incantesimo) | «Forma Mostruosa (Druido)» |
| Debilitating Strikes (privilegio) | Colpo Debilitante | Debilitating Strike (azione) | Nessuna: è la stessa regola |
| Mirror Shield (guerriero) | Scudo Riflettente | Reflecting Shield (oggetto) | Nessuna: tipi diversi |
| polymorph (tratto) | Metamorfosi | Metamorphosis (incantesimo) | Nessuna: tipi diversi |
| razing (tratto) | Demolitrice | Demolishing (runa) | Nessuna: tipi diversi |
| minion, monitor (tratti) | Servitore, Osservatore | Servant, Spotter (background) | Nessuna: tipi diversi |
| Scoundrel (tratto di persona di Curtain Call) | | «Canaglia» | Allinearlo a «Furfante» insieme al racket |
| Counter Perform (Dedizione del Bardo) | Contro Esibirsi | Counter Performance (incantesimo) = «Contro Esibizione» | Nessuna: nomi vicini ma distinti |

Le proposte in «» sono state cercate fra i nomi dell'app e risultano libere; «Ripresa» e «Focalizzante» sono state controllate solo fra i tratti.

Alcuni nomi nuovi coincidono con capacità di creature (Travolgere, Avanzata Protetta, Lancio Lontano, Risata Beffarda, Battere le Ali, Persistenza Ostinata, Artiglio Afferrante, Colpo Debilitante, Impeto): i nomi dei mostri restano, nessuna azione.

## Nomi decisi dall'utente che la wiki contraddice

La riga 3 del glossario riporta la decisione dell'utente del 2026-12-22 («Allinea tutto»): un nome letto sulla wiki vince anche sui nomi approvati prima. Qui sono elencati perché chi applica il lotto lo sappia; **nessuno è stato cambiato**.

| Inglese | Deciso | Wiki | Quando e dove |
|---|---|---|---|
| primal | primordiale, «mai primeva» | primevo, primeva | 2026-11-13, glossario riga 70 |
| subtle (tratto) | Celato | Inavvertibile | 2026-11-15, glossario riga 229 |
| focus (tratto) | Focalizzazione | Focalizzato | 2026-11-20, glossario riga 229 |
| Death Roll | Avvitamento Mortale | Rotolata Mortale | 2026-11-20, glossario righe 288 e 424 |
| Hopeful Athamaru | Athamaru Speranzoso | Athamaru Aspirante | 2026-11-21, glossario riga 346 |
| Pitborn | Nato nell'Abisso | Figlio della Fossa | 2026-11-25, glossario riga 488 |
| Hellspawn, Grimspawn | Generato dall'Inferno, Generato dall'Ombra | Progenie Infernale, Progenie Tetra | 2026-11-25, glossario riga 488 |
| Lawbringer, Musetouched | Portatore della Legge, Toccato dalle Muse | Tesmoforo, Prescelto dalle Muse | 2026-11-25, glossario riga 488 |
| Predictive Purchase, Ricochet Stance | Acquisto Predittivo, Posizione del Rimbalzo | Acquisto Profetico, Posizione da Rimbalzo | 2026-11-25, glossario riga 488 |
| nephilim, hex, incarnate (tratti) | Nefilim, Maleficio, Incarnato | Nephilim, Fattura, Incarnazione | 2026-11-25, lotto N2 |
| Cloistered Cleric, Warpriest (dottrine) | Chierico Chiuso, Guerriero Sacro | Ecclesiastico, Soldato della Fede | 2026-11-25, lotto N2 |
| Flurry | Fitta | Raffica | 2026-11-25, lotto N2 |
| Patroni: Wilding Steward, Devourer of Decay, Spinner of Threads, The Inscribed One, Starless Shadow, Ripple in the Deep, Whisper of Wings | nomi attuali in tabella | nomi in tabella | 2026-11-25, lotto N2 |
| Scuole: Ars Grammatica, Protean Form, Battle Magic, Civic Wizardry | nomi attuali in tabella | nomi in tabella | 2026-11-25, lotto N2 |
| Tesi: Experimental Spellshaping, Spell Substitution, Staff Nexus, Improved Familiar Attunement | nomi attuali in tabella | nomi in tabella | 2026-11-25, lotto N2 |
| Lesson of Decay, Mischief, the Flock | Decadimento, Malizia, Gregge | Decomposizione, Birbanteria, Stormo | 2026-11-25, lotto N2 |
| Thunderclap Spell | Tuono Fragoroso | Incantesimo Tonante | 2026-11-26, glossario riga 475 |
| Primal Focus, Linked Focus | Focalizzazione Primordiale, Focalizzazione Collegata | Focalizzazione Primeva, Focalizzazione Connessa | 2026-11-28 e 2026-11-30, glossario riga 511 |
| mindless | Privo di mente | Privo di Intelletto | 2026-11-29, glossario riga 479 |
| minion | Tirapiedi | Servitore | 2026-12-02, glossario riga 179 |
| spell rank | rango, «mai grado» nei riti | grado | 2026-12-02, glossario riga 514 |
| Mosquito Witch | Strega delle Zanzare | assente (la classe diventa Fattucchiere) | 2026-12-02, glossario righe 21 e 514 |
| Swipe | Sferzata | Fendente Poderoso | 2026-12-04, glossario riga 517 (nasce per le creature) |
| fiend | immondo | nefando | 2026-12-05, glossario riga 225 |

Nella stessa situazione, ma **senza** una decisione dell'utente trovata: Quilled Athamaru (l'utente l'ha segnato «da rivedere» il 2026-11-12), injury e contact (coordinatore, «da confermare dall'utente», 2026-11-24), Greater Rogue Reflexes, Perception Legend, Master Tricks, Scout's Warning, Stonemason's Eye, Mobile Shot Stance, Companion's Cry, Warden's Boon (coordinatore, 2026-12-10), Aggressive Block (delegato, 2026-12-05).

Cade anche la regola «stirpi e creature con il nome dell'edizione italiana di D&D» (glossario riga 26) per Changeling, oggi «Cangiante».

**Confermati dalla wiki**: Pristine Weapon = Arma Incontaminata, Verdant = Verdeggiante, Domain Focus = Focalizzazione del Dominio, Spirit Familiar = Famiglio Spirituale, Evasive Reflexes = Riflessi Evasivi, Angelkin = Angelico, dinosaur = Dinosauro.

## Creature toccate

La pagina Bestiario della wiki è vuota e i nomi dei mostri restano quelli decisi. Un tratto, una stirpe o una classe nuova entra però in questi nomi:

| Termine | Creature o capacità |
|---|---|
| Witch | Gourd Leshy Witch (Leshy Zucca Strega), Gunwitch (Strega Pistolera), Mosquito Witch |
| Rogue | Copper Hand Rogue (Ladro della Mano di Rame), Drow Rogue (Ladro Drow) |
| Vine Leshy | Vine Leshy (Leshy Liana): è lo stesso nome del lignaggio, che diventa Leshy Rampicante |
| Umbral Gnome | Umbral Gnome Warrior (Guerriero Gnomo Umbrale): il lignaggio diventa Umbratile |
| Fey-Touched | Fey-Touched Great Wolf (Grande Lupo Toccato dalle Fate) |
| Changeling | Changeling Exile (Esule Cangiante) |
| Pitborn, Lawbringer, Warpriest | Pitborn Adept (Adepto Nato nell'Abisso), Lawbringer Warpriest (Guerriero Sacro Portatore della Legge) |
| primal | Primal Mantis (Mantide Primordiale) |
| fiend | Fiend Caller (Evocatore di Immondi), Fiendish Lunge, Fiendish Healing, Fiendish Temptation |
| unholy | Unholy Greatsword, Unholy Spiked Gauntlet, Returning Unholy Trident |
| minion | Imp Minion (Imp Tirapiedi) |
| Scoundrel, Mastermind | Charming Scoundrel (Canaglia Affascinante), Mastermind e Ratajin Mastermind (Mente Criminale); Vampire Mastermind è già «Vampiro Stratega» |
| Ruffian | Azarketi Ruffian e Abberton Ruffian sono «Furfante», nome nuovo del racket Scoundrel; Ruffian è «Teppista» |

## Dubbi

1. **Feathered Flechettes** = Piume Taglienti: la wiki lo mette al livello 8, Foundry al 6. Il significato torna ed è l'unico rimasto dell'archetipo.
2. **Bonded Focus** = «Localizzazione Legata»: livello e prerequisito tornano, ma «Localizzazione» sembra un refuso di «Focalizzazione». Proposta: «Focalizzazione Legata».
3. **Spinning Stand**: la wiki scrive «Rialzata Rotante o». Tolta la «o» finale.
4. **Uplifting Winds** = Venti Ascensionali: livello 16 sulla wiki, 12 in Foundry. L'effetto coincide.
5. **Toppling Transformation** = Trasformazione Dislocante: abbinato per esclusione fra i talenti di livello 6 del druido.
6. **Weapon Mastery** del ranger = «Maestria con le Armi da Guerra»: in Foundry il nome è condiviso con altre classi, quindi non si può cambiare solo per il ranger senza una voce propria.
7. **Untamed Order**: la wiki scrive sia «Ordine Selvaggio» sia «Ordine del Selvaggio». Tenuto il primo, già nell'app.
8. **Ley Line Conduit** = «Attingere alle Linee Temporanee»: «Temporanee» sembra un errore della wiki (l'app usa «linea ley»). Da decidere.
9. **status bonus** = «bonus di status» e **Bulk** = «Volume»: il primo è letto in una sola pagina, il secondo nel nome della pagina `Volume`, che non ho aperto. Toccano molti testi: conviene una seconda conferma prima di applicarli.
10. **Fattucchiere** è maschile, «Strega» femminile: cambiano articoli, aggettivi e participi in tutti i testi della classe.
11. **Ranger**: la classe è già «Ranger», ma l'app ha ancora «(Ramingo)» in alcuni nomi di talento (Master Spotter, Improved Twin Riposte, Mature Animal Companion). Incoerenza di oggi, non del lotto.

## Pagine non lette o vuote

- `Popolazioni`: non esiste. `Glossario` e `Bestiario`: vuote. Le pagine speciali (`Speciale:TutteLePagine`) sono rifiutate: non ho insistito.
- Non aperte: `Domini`, `Volume`, `Talenti_di_Stirpe` (i talenti sono stati letti dalle pagine delle singole stirpi) e le pagine dei singoli tratti (basta `Tratti`).
- `Talenti_di_Classe` e `Talenti_di_Archetipo` non danno il nome inglese: lì l'abbinamento è per livello, tratti, prerequisiti ed effetto.
- Nessuna casella anti-bot.

Fuori dal lotto, trovati nelle stesse pagine: i nomi delle fatture (incantesimi) e i compagni animali de L'Ululato della Natura, che l'app non ha in `src/data/pets.ts`.

---

## 1. Stirpi, lignaggi e talenti di stirpe

178 uguali, 225 diversi, 0 dubbi; assenti 279 lignaggi e 1385 talenti.

### Lignaggi: diversi

Prova: elenco intero dei lignaggi della stirpe, significato ed effetto; Changeling e Nephilim `F`.

| Inglese | Oggi | Wiki |
|---|---|---|
| Woodland Elf | Elfo dei Boschi | Elfo Silvano |
| Whisper Elf | Elfo Sussurrante | Elfo dei Sussurri |
| Rock Dwarf | Nano della Roccia | Nano delle Rocce |
| Strong-Blooded Dwarf | Nano dal Sangue Forte | Nano dal Sangue Vigoroso |
| Fey-Touched Gnome | Gnomo Toccato dalle Fate | Gnomo Fatato |
| Sensate Gnome | Gnomo Sensitivo | Gnomo Sensoriale |
| Umbral Gnome | Gnomo Umbrale | Gnomo Umbratile |
| Charhide Goblin | Goblin Pellecarbone | Goblin Abbrustolito |
| Razortooth Goblin | Goblin Denti Affilati | Goblin Denti di Rasoio |
| Unbreakable Goblin | Goblin Infrangibile | Goblin Indistruttibile |
| Twilight Halfling | Halfling del Crepuscolo | Halfling Crepuscolare |
| Jinxed Halfling | Halfling Iellato | Halfling Iettatore |
| Wildwood Halfling | Halfling dei Boschi Selvatici | Halfling Selvatico |
| Nomadic Halfling | Halfling Nomade | Halfling Vagabondo |
| Vine Leshy | Leshy Liana | Leshy Rampicante |
| Battle-Ready Orc | Orco Pronto alla Battaglia | Orco Battagliero |
| Badlands Orc | Orco delle Terre desolate | Orco dei Calanchi |
| Rainfall Orc | Orco della Pioggia | Orco delle Foreste Pluviali |
| Winter Orc | Orco dell'Inverno | Orco Invernale |
| Hold-Scarred Orc | Orco Segnato dalla Fortezza | Orco Sfigurato |
| Grave Orc | Orco della Tomba | Orco delle Tombe |
| Skilled Human | Umano Esperto | Umano Abile |
| Hopeful Athamaru | Athamaru Speranzoso | Athamaru Aspirante |
| Coral Athamaru | Athamaru del Corallo | Athamaru Corallino |
| Quilled Athamaru | Athamaru Aculeato | Athamaru Spinato |
| Stoutheart Centaur | Centauro Cuore Saldo | Centauro Intrepido |
| Mottle-Coat Centaur | Centauro Mantello Screziato | Centauro Manto Screziato |
| Budding Speaker Centaur | Centauro Oratore Nascente | Centauro Oratore in Erba |
| Ponygait Centaur | Centauro Andatura da Pony | Centauro Pony |
| Fleetwind Centaur | Centauro Vento Veloce | Centauro Veloce |
| Ironhoof Centaur | Centauro Zoccolo di Ferro | Centauro Zoccolo Ferreo |
| Reef Merfolk | Marinide della Barriera Corallina | Marinide Corallino |
| Carcharodon Merfolk | Marinide Carcarodonte | Marinide Squalo |
| Sailfish Merfolk | Marinide Pesce Vela | Marinide Vela |
| Littlehorn Minotaur | Minotauro Piccole Corna | Minotauro a Corna Piccole |
| Ghost Bull Minotaur | Minotauro Toro Fantasma | Minotauro Fantasma |
| Glacier Cavern Minotaur | Minotauro delle Caverne di Ghiaccio | Minotauro Glaciale |
| Slabsoul Minotaur | Minotauro Anima di Pietra | Minotauro Litico |
| Stalker Minotaur | Minotauro Cacciatore | Minotauro Pedinatore |
| Climbing Animal | Animale Rampicante | Animale Scalatore |
| Breaker Surki | Surki Frantumatore | Surki Distruttore |
| Hardshell Surki | Surki Guscio Duro | Surki Guscioduro |
| Changeling | Cangiante | Changeling |
| Nephilim | Nefilim | Nephilim |

### Talenti di stirpe: diversi

Prova: `F` per tutti (nome inglese nella voce della wiki), più il livello.

| Inglese | Oggi | Wiki | Prova |
|---|---|---|---|
| **Elfo** | | | |
| Forlorn | Desolato | Affranto | F, L1 |
| Unwavering Mien | Aspetto Imperturbabile | Contegno Risoluto | F, L1 |
| Martial Experience | Esperienza Marziale | Esperienza Bellica | F, L5 |
| Ageless Patience | Pazienza Senza Età | Pazienza Sempiterna | F, L5 |
| Tree Climber (Elf) | Arrampicatore sugli Alberi (Elfo) | Arrampicarsi sugli Alberi | F, L9 |
| Avenge Ally | Vendetta per l'Alleato | Vendicare Alleato | F, L13 |
| Magic Rider | Cavaliere Magico | Solcamagie | F, L17 |
| **Gnomo** | | | |
| Animal Accomplice | Complice Animale | Complicità con un Animale | F, L1 |
| Animal Elocutionist | Oratore Animale | Conversare con gli Animali | F, L1 |
| Razzle-Dazzle | Abbagliamento | Distrazione Accecante | F, L1 |
| Gnome Weapon Familiarity | Familiarità con le Armi Gnome | Familiarità con le Armi Gnomesche | F, L1 |
| Illusion Sense | Senso delle Illusioni | Intuire Illusioni | F, L1 |
| Gnome Obsession | Ossessione Gnomica | Ossessione Gnomesca | F, L1 |
| Project Persona | Proiezione della Persona | Proiettare Immagine | F, L5 |
| Life Leap | Balzo Vitale | Salto Vitale | F, L9 |
| **Goblin** | | | |
| Junk Tinker | Artigiano dei Rottami | Armeggiare con i Rottami | F, L1 |
| Burn It! | Bruciala! | Brucialo! | F, L1 |
| Goblin Song | Canto Goblin | Canzone Goblin | F, L1 |
| Rough Rider | Cavaliere Rude | Cavaliere Grossolano | F, L1 |
| Very Sneaky | Molto Furtivo | Furtivissimo | F, L1 |
| City Scavenger | Razziatore Urbano | Rovistatore Urbano | F, L1 |
| Loud Singer | Cantante Rumoroso | A Squarciagola | F, L5 |
| Kneecap | Rotula | Negli Stinchi | F, L5 |
| Cling | Aggrapparsi | Aggancio | F, L9 |
| Cave Climber | Scalatore di Caverne | Scalacaverne | F, L9 |
| Skittering Scuttle | Scatto Striscante | Scatto Veloce | F, L9 |
| Very, Very Sneaky | Molto, Molto Furtivo | Furtivissimissimo | F, L13 |
| Reckless Abandon | Abbandono Sconsiderato | Sfrenato Abbandono | F, L17 |
| **Halfling** | | | |
| Titan Slinger | Frombolatore dei Titani | Fromboliere dei Titani | F, L1 |
| Watchful Halfling | Halfling Vigile | Halfling Guardingo | F, L1 |
| Unfettered Halfling | Halfling Senza Vincoli | Halfling Liberto | F, L1 |
| Folksy Patter | Parlantina Popolana | Parlantina Folcloristica | F, L1 |
| Sure Feet | Piedi Sicuri | Piede Saldo | F, L1 |
| Step Lively | Passo Svelto | Passo Incalzante | F, L5 |
| Guiding Luck | Fortuna Guida | Guidato dalla Fortuna | F, L9 |
| Irrepressible (Halfling) | Irrefrenabile (Halfling) | Incontenibile | F, L9 |
| Toppling Dance | Danza Ribaltante | Danza Ruzzolante | F, L13 |
| Ceaseless Shadows | Ombre Incessanti | Ombre Senza Fine | F, L13 |
| Shadow Self | Io Ombra | Ombra Personale | F, L17 |
| **Leshy** | | | |
| Undaunted | Impavido | Irriducibile | F, L1 |
| Shadow of the Wilds | Ombra della Natura Selvaggia | Ombre delle Zone Selvagge | F, L1 |
| Grasping Reach | Portata Prensile | Portata Afferrante | F, L1 |
| Speak with Kindred | Parlare con i Simili | Parlare con i Propri Simili | F, L5 |
| Anchoring Roots | Radici Ancoranti | Radici di Ancoraggio | F, L5 |
| Ritual Reversion | Ritorno Rituale | Reversione Rituale | F, L5 |
| Lucky Keepsake | Portafortuna | Ricordino Fortunato | F, L9 |
| Solar Rejuvenation | Ringiovanimento Solare | Rinvigorimento Solare | F, L9 |
| Cloak of Poison | Mantello di Veleno | Manto di Veleno | F, L13 |
| Flourish and Ruin | Fioritura e Rovina | Prospera e Rovina | F, L17 |
| **Nano** | | | |
| Dwarven Doughtiness | Robustezza Nanica | Ardimento Nanico | F, L1 |
| Rock Runner | Corridore di Roccia | Corridore della Roccia | F, L1 |
| Unburdened Iron | Ferro Senza Peso | Ferro Leggero | F, L1 |
| Stonemason's Eye | Occhio dello Scalpellino | Occhio da Muratore | F, L1 |
| Mountain Strategy | Strategia di Montagna | Strategia Montana | F, L1 |
| Boulder Roll | Rotolamento del Macigno | Masso Rotolante | F, L5 |
| Defy the Darkness | Sfida l'Oscurità | Sfidare l'Oscurità | F, L5 |
| Stonewalker | Camminatore di Pietra | Camminare nella Roccia | F, L9 |
| Echoes in Stone | Echi nella Pietra | Echi della Pietra | F, L9 |
| Mountain's Stoutness | Robustezza della Montagna | Solidità della Montagna | F, L9 |
| March the Mines | Marcia nelle Miniere | Marcia delle Miniere | F, L13 |
| Stonewall | Muro di Pietra | Autopietrificazione | F, L17 |
| Stonegate | Porta di Pietra | Portale nella Roccia | F, L17 |
| **Orco** | | | |
| Beast Trainer | Addestratore di Bestie | Ammaestratore di Bestie | F, L1 |
| Hold Mark | Marchio di Presa | Marchio del Possedimento | F, L1 |
| Iron Fists | Pugni di Ferro | Pugni d'Acciaio | F, L1 |
| Scar-Thick Skin | Pelle Spessa Cicatrizzata | Cicatrici Spesse | F, L5 |
| Bloody Blows | Colpi Sanguinosi | Colpi Insanguinati | F, L5 |
| Defy Death | Sfida la Morte | Sfidare la Morte | F, L5 |
| Spell Devourer | Divoratore di Incantesimi | Divoraincantesimi | F, L13 |
| Rampaging Ferocity | Ferocia Devastante | Ferocia Scatenata | F, L17 |
| **Umano** | | | |
| General Training | Addestramento Generale | Addestramento Generico | F, L1 |
| Unconventional Weaponry | Armi non Convenzionali | Armamentario Non Convenzionale | F, L1 |
| Adaptive Adept | Adepto Adattivo | Adepto Adattabile | F, L5 |
| Clever Improviser | Improvvisatore Astuto | Improvvisatore Ingegnoso | F, L5 |
| Cooperative Soul | Anima Cooperativa | Animo Cooperativo | F, L9 |
| Multitalented | Multitalento | Poliedrico | F, L9 |
| Hardy Traveler | Viaggiatore Tenace | Viaggiatore Robusto | F, L9 |
| Advanced General Training | Addestramento Generale Avanzato | Addestramento Generico Avanzato | F, L13 |
| Stubborn Persistence | Perseveranza Ostinata | Persistenza Ostinata | F, L13 |
| Bounce Back | Rimbalzo | Riprendersi | F, L13 |
| **Athamaru** | | | |
| Elver Pet | Animale Anguilla | Ceca Addomesticata | F, L1 |
| Ocean Wariness | Diffidenza Marina | Diffidenza Oceanica | F, L1 |
| Emit Defensive Odor | Emissione di Odore Difensivo | Emettere Odore Difensivo | F, L1 |
| Community-Minded | Spirito Comunitario | Mentalità Comunitaria | F, L1 |
| Coral Symbiotes | Simbiosi Corallina | Simbionti Corallini | F, L1 |
| Growing Eel Friend | Amico Anguilla Crescente | Anguilla Addomesticata | F, L5 |
| Riptide Mount | Cavalcatura della Risacca | Cavalcare la Corrente | F, L5 |
| Noxious Odor | Odore Nocivo | Odore Nauseante | F, L5 |
| Swift Eel Mount | Cavalcatura Anguilla Veloce | Cavalcatura Anguilla Rapida | F, L13 |
| Attuned Electroreceptors | Elettrorecettori Sintonizzati | Elettrocettori Sintonizzati | F, L13 |
| Rapid Pheromone Recovery | Rapido Recupero di Feromoni | Feromoni ad Accumulo Rapido | F, L13 |
| Moray Ambush | Imboscata della Murena | Agguato della Murena | F, L17 |
| Coral Lifeline | Ancora Corallina | Salvezza Corallina | F, L17 |
| **Centauro** | | | |
| Skilled Herbalist | Erborista Esperto | Erborista Abile | F, L1 |
| Centaur Weapon Familiarity | Familiarità con le Armi Centauro | Familiarità con le Armi dei Centauri | F, L1 |
| Practiced Brawn | Forza Allenata | Fisico Allenato | F, L1 |
| Centaur Lore | Sapienza Centauro | Sapienza dei Centauri | F, L1 |
| Distant Archer | Arciere a Distanza | Mira a Lunga Gittata | F, L5 |
| Speaker in Training | Oratore in Addestramento | Oratore in Formazione | F, L5 |
| Fierce Competitor | Competitore Feroce | Concorrente Agguerrito | F, L9 |
| Herbal Forager | Raccoglitore di Erbe | Foraggiatore di Erbe | F, L9 |
| Ride On | Continua a Cavalcare | Galoppata Instancabile | F, L9 |
| Camouflage Coat | Mantello Mimetico | Manto Mimetico | F, L13 |
| Incredible Sprint | Scatto Incredibile | Sprint Incredibile | F, L13 |
| Trample (Centaur) | Calpestare (Centauro) | Travolgere | F, L13 |
| Merge with the Source | Fondersi con la Fonte | Fusione con la Fonte | F, L17 |
| **Marinide** | | | |
| Seasong | Canto Marino | Canto del Mare | F, L1 |
| Merfolk Weapon Familiarity | Familiarità con le Armi Marinide | Familiarità con le Armi dei Marinidi | F, L1 |
| Wave Speaker | Parlante delle Onde | Idriloquo | F, L1 |
| Apprentice Sea Witch | Apprendista Strega del Mare | Apprendista Fattucchiere Marino | F, L5 |
| Strong Tail | Coda Forte | Coda Vigorosa | F, L5 |
| Ill Tide | Marea Malsana | Ondata di Sfortuna | F, L9 |
| Sea Witch | Strega del Mare | Fattucchiere Marino | F, L13 |
| Doom of Sailors | Sciagura dei Marinai | Rovina dei Marinai | F, L17 |
| **Minotauro** | | | |
| Artisanal Crafter | Artigiano Esperto | Artigiano Tradizionale | F, L1 |
| Minotaur Weapon Familiarity | Familiarità con le Armi Minotauro | Familiarità con le Armi dei Minotauri | F, L1 |
| Pantheon Magic | Magia del Pantheon | Magia del Panteon | F, L1 |
| Keen Nose | Naso Fine | Naso Acuto | F, L1 |
| Eye for Masonry | Occhio per la Muratura | Occhio per la Pietra | F, L1 |
| Cattle Speech | Parlare con il Bestiame | Parlare col Bestiame | F, L1 |
| Minotaur Lore | Sapienza Minotauro | Sapienza dei Minotauri | F, L1 |
| Labyrinthine Echoes | Echi del Labirinto | Echi Labirintici | F, L5 |
| Puzzle Solver | Risolutore di Enigmi | Enigmista | F, L5 |
| Stretching Reach | Portata Allungata | Portata Estesa | F, L5 |
| Siphon Torment | Sifone del Tormento | Assorbire Tormento | F, L9 |
| Goring Charge | Carica Cornuta | Incornata in Carica | F, L9 |
| Friendly Fling | Proiezione Amichevole | Lancio Amichevole | F, L9 |
| Phantom Charm | Fascino Fantasma | Fortuna Fantasma | F, L13 |
| Shift the Little Ones | Spostare i Piccoli | Spostare i Piccoletti | F, L13 |
| Begin Stampede | Dare Inizio alla Stampede | Carica della Mandria | F, L17 |
| **Animale Risvegliato** | | | |
| Learn by Watching | Imparare Osservando | Apprendimento per Osservazione | F, L1 |
| You're So Cute! | Sei Così Carino! | Che Carino! | F, L1 |
| Tooth and Claw | Zanne e Artigli | Dente e Artiglio | F, L1 |
| Take Flight | Spiccare il Volo | Prendere il Volo | F, L1 |
| Awakened Animal Lore | Sapienza Animale Risvegliata | Sapienza dell'Animale Risvegliato | F, L1 |
| Sea Legs | Gambe di Mare | Zampe Acquatiche | F, L1 |
| Land Legs | Gambe da Terra | Zampe Terrestri | F, L1 |
| Strong of Wing | Ali Robuste | Ali Forti | F, L5 |
| Wild Stride | Passo Selvaggio | Avanzata Selvaggia | F, L5 |
| Fierce Grasp | Presa Feroce | Morsa Feroce | F, L5 |
| Late Awakener | Risveglio Tardivo | Risveglio Ritardato | F, L5 |
| Scurry! | Zampettare! | Zampettare Via | F, L5 |
| Animal Summoner | Evocatore di Animali | Evocatore Animale | F, L9 |
| Full Flight | Volo Completo | Volo Naturale | F, L9 |
| Awaken Others | Risvegliare gli Altri | Risvegliare Altri | F, L13 |
| Sharpened Senses | Sensi Affinati | Sensi Acuti | F, L13 |
| Awakened Stride | Passo Risvegliato | Avanzata Risvegliata | F, L17 |
| Fearsome Form | Forma Temibile | Forma Spaventosa | F, L17 |
| **Surki** | | | |
| Small Speak | Parlare a Bassa Voce | Parlare con gli Insetti | F, L1 |
| Vestigial Magicsense | Senso Magico Vestigiale | Percezione Magica Vestigiale | F, L1 |
| Surki Lore | Sapienza Surki | Sapienza sui Surki | F, L1 |
| Sequestered Spell | Incantesimo Isolato | Trucchetto Sequestrato | F, L1 |
| Tunnel Roll | Rotolamento nel Tunnel | Appallottolarsi | F, L5 |
| Consume Magic | Consumare la Magia | Divorare Magia | F, L9 |
| Magitaxis | Magitassi | Magitassia | F, L13 |
| Generation Digger | Scavatore di Generazioni | Scavatore Generazionale | F, L13 |
| Unlimited Pluripotency | Pluripotenza Illimitata | Pluripotenzialità Illimitate | F, L17 |
| **Aiuvarin** | | | |
| Earned Glory | Gloria Guadagnata | Gloria Acquisita | F, L1 |
| Supernatural Charm | Fascino Soprannaturale | Fascino Sovrannaturale | F, L5 |
| **Dromaar** | | | |
| Monstrous Peacemaker | Pacificatore Mostruoso | Mediatore Mostruoso | F, L1 |
| **Changeling** | | | |
| Callow May | Maggio Inesperto | Prole Acerba | F, L1 |
| Slag May | Maggio Scoria | Prole delle Pietre | F, L1 |
| Brine May | Maggio Salmastro | Prole della Salsedine | F, L1 |
| Dream May | Maggio Sognante | Prole dei Sogni | F, L1 |
| Changeling Lore | Sapienza Cangiante | Sapienza Changeling | F, L1 |
| Mist Child | Figlio della Nebbia | Figlio delle Nebbie | F, L5 |
| Called | Chiamato | Richiamato | F, L5 |
| **Nephilim** | | | |
| Pitborn | Nato nell'Abisso | Figlio della Fossa | F, L1 |
| Musetouched | Toccato dalle Muse | Prescelto dalle Muse | F, L1 |
| Hellspawn | Generato dall'Inferno | Progenie Infernale | F, L1 |
| Grimspawn | Generato dall'Ombra | Progenie Tetra | F, L1 |
| Lawbringer | Portatore della Legge | Tesmoforo | F, L1 |
| Nephilim Eyes | Occhi dei Nefilim | Occhi Nephilim | F, L1 |
| Nephilim Lore | Sapienza Nefilim | Sapienza Nephilim | F, L1 |
| Scion of Many Planes | Discendente di Molti Piani | Erede Multiplanare | F, L5 |
| Nephilim Resistance | Resistenza dei Nefilim | Resistenza Nephilim | F, L5 |
| Celestial Magic | Magia Celeste | Magia Celestiale | F, L9 |
| Fiendish Magic | Magia Immonda | Magia Nefanda | F, L9 |
| Celestial Mercy | Pietà Celeste | Compassione Celestiale | F, L13 |
| Summon Nephilim Kin | Evocare Parente Nefilim | Evoca Genia Nephilim | F, L13 |
| Slip Sideways | Scivolare di Lato | Traslocazione Nefanda | F, L13 |

### Uguali

**Stirpi** (tutte): Elf = Elfo; Gnome = Gnomo; Goblin = Goblin; Halfling = Halfling; Leshy = Leshy; Dwarf = Nano; Orc = Orco; Human = Umano; Athamaru = Athamaru; Centaur = Centauro; Merfolk = Marinide; Minotaur = Minotauro; Awakened Animal = Animale Risvegliato; Surki = Surki.

**Lignaggi**: Ancient Elf = Elfo Antico; Arctic Elf = Elfo Artico; Cavern Elf = Elfo delle Caverne; Seer Elf = Elfo Veggente; Forge Dwarf = Nano della Forgia; Death Warden Dwarf = Nano Guardiano della Morte; Ancient-Blooded Dwarf = Nano dal Sangue Antico; Chameleon Gnome = Gnomo Camaleonte; Wellspring Gnome = Gnomo della Sorgente; Snow Goblin = Goblin delle Nevi; Irongut Goblin = Goblin Stomaco di Ferro; Gutsy Halfling = Halfling Coraggioso; Hillock Halfling = Halfling delle Colline; Seaweed Leshy = Leshy Alga; Cactus Leshy = Leshy Cactus; Leaf Leshy = Leshy Foglia; Fruit Leshy = Leshy Frutto; Fungus Leshy = Leshy Fungo; Lotus Leshy = Leshy Loto; Root Leshy = Leshy Radice; Gourd Leshy = Leshy Zucca; Deep Orc = Orco delle Profondità; Versatile Human = Umano Versatile; Kaleidoscopic Athamaru = Athamaru Caleidoscopico; Abyssal Merfolk = Marinide Abissale; Pelagic Merfolk = Marinide Pelagico; Roaming Minotaur = Minotauro Errante; Running Animal = Animale Corridore; Swimming Animal = Animale Nuotatore; Flying Animal = Animale Volante; Elytron Surki = Surki Elitra; Lantern Surki = Surki Lanterna; Aiuvarin = Aiuvarin; Dromaar = Dromaar.

**Elfo**: Nimble Elf = Elfo Agile; Elven Weapon Familiarity = Familiarità con le Armi Elfiche; Ancestral Longevity = Longevità Ancestrale; Otherworldly Magic = Magia Ultraterrena; Elven Lore = Sapienza Elfica; Ancestral Suspicion = Sospetto Ancestrale; Otherworldly Acumen = Acume Ultraterreno; Expert Longevity = Longevità Esperta; Elf Step = Passo Elfico; Universal Longevity = Longevità Universale.

**Gnomo**: Fey Fellowship = Compagnia Fatata; First World Magic = Magia del Primo Mondo; Energized Font = Fonte Energizzata; First World Adept = Adepto del Primo Mondo; Vivacious Conduit = Condotto Vivace; Cautious Curiosity = Curiosità Cauta; Instinctive Obfuscation = Offuscamento Istintivo; Homeward Bound = Ritorno a Casa.

**Goblin**: Goblin Weapon Familiarity = Familiarità con le Armi Goblin; Goblin Lore = Sapienza Goblin; Goblin Scuttle = Scatto Goblin; Vandal = Vandalo.

**Halfling**: Prairie Rider = Cavaliere della Prateria; Halfling Weapon Familiarity = Familiarità con le Armi Halfling; Halfling Luck = Fortuna Halfling; Distracting Shadows = Ombre Distraenti; Halfling Lore = Sapienza Halfling; Cultural Adaptability = Adattabilità Culturale; Unhampered Passage = Passaggio Senza Ostacoli.

**Leshy**: Seedpod = Baccello; Harmlessly Cute = Innocuamente Carino; Leshy Lore = Sapienza Leshy; Leshy Superstition = Superstizione Leshy; Leshy Glide = Planata Leshy; Thorned Seedpod = Baccello Spinoso; Bark and Tendril = Corteccia e Viticci; Call of the Green Man = Richiamo dell'Uomo Verde; Regrowth = Ricrescita.

**Nano**: Dwarven Weapon Familiarity = Familiarità con le Armi Naniche; Dwarven Lore = Sapienza Nanica; Dwarven Reinforcement = Rinforzo Nanico; Stone Bones = Ossa di Pietra; Telluric Power = Potere Tellurico.

**Orco**: Orc Weapon Familiarity = Familiarità con le Armi Orchesche; Orc Ferocity = Ferocia Orchesca; Orc Lore = Sapienza Orchesca; Orc Superstition = Superstizione Orchesca; Tusks (Orc) = Zanne; Athletic Might = Possanza Atletica; Undying Ferocity = Ferocia Immortale; Pervasive Superstition = Superstizione Pervasiva; Ferocious Beasts = Bestie Feroci; Incredible Ferocity = Ferocia Incredibile.

**Umano**: Natural Skill = Abilità Naturale; Natural Ambition = Ambizione Naturale; Cooperative Nature = Natura Cooperativa; Haughty Obstinacy = Ostinazione Altezzosa; Adapted Cantrip = Trucchetto Adattato; Sense Allies = Percepire Alleati; Group Aid = Aiuto di Gruppo; Incredible Improvisation = Improvvisazione Incredibile; Heroic Presence = Presenza Eroica.

**Athamaru**: Athamaru Weapon Familiarity = Familiarità con le Armi Athamaru; Pheromonal Message = Messaggio Feromonico; Athamaru Lore = Sapienza Athamaru; Coral Growth = Crescita Corallina; Skilled Swimmer = Nuotatore Abile; Emissary Assistance = Assistenza dell'Emissario; Moray Eel Mount = Cavalcatura Murena; Coral Detoxification = Disintossicazione Corallina; Persistent Odor = Odore Persistente; Coral Reserve = Riserva Corallina; Offensive Odor = Odore Offensivo.

**Centauro**: Steelhoof = Zoccolo d'Acciaio; Accommodating Mount = Cavalcatura Accomodante; Proud Mentor = Mentore Orgoglioso; Speaker's Defense = Difesa dell'Oratore; Mentor of Legends = Mentore di Leggende; Stubborn Defiance = Sfida Ostinata; Miraculous Medic = Medico Miracoloso; Starshot Arrow = Freccia Stellare.

**Marinide**: Swimmer's Guidance = Guida del Nuotatore; Ocean's Bite = Morso dell'Oceano; Merfolk Lore = Sapienza Marinide; Healing Flesh = Carne Curativa; Fishblooded = Sangue di Pesce; Siren Song = Canto della Sirena; Shore Gift = Dono della Riva; Tears of Pearl = Lacrime di Perla; Pummeling Whirlpool = Vortice Martellante; Kraken's Call = Richiamo del Kraken.

**Minotauro**: Friendly Nudge = Spintarella Amichevole; Beast of Burden = Bestia da Soma; Natural Orienteering = Orientamento Naturale; Alarming Disappearance = Scomparsa Allarmante; Stone Passage = Passaggio di Pietra; Threatening Pursuit = Inseguimento Minaccioso; Into the Labyrinth = Nel Labirinto.

**Animale Risvegliato**: Fascinated by Society = Affascinato dalla Società; Awakened Magic = Magia Risvegliata; Natural Senses = Sensi Naturali; Natural Ambassador = Ambasciatore Naturale; Urban Jungle = Giungla Urbana; Digger = Scavatore; True Senses = Sensi Veri.

**Surki**: Surki Weapon Familiarity = Familiarità con le Armi Surki; Secondary Adaptation = Adattamento Secondario; Chemical Trail = Scia Chimica; Grand Metamorphosis = Grande Metamorfosi; Nodal Healing = Guarigione Nodale; Nodal Regeneration = Rigenerazione Nodale.

**Aiuvarin**: Elf Atavism = Atavismo Elfico; Inspire Imitation = Ispirare Imitazione.

**Dromaar**: Orc Sight = Vista Orchesca.

**Changeling**: Hag Claws = Artigli della Megera; Hag's Sight = Vista della Megera; Accursed Claws = Artigli Maledetti; Occult Resistance = Resistenza Occulta; Hag Magic = Magia della Megera.

**Nephilim**: Angelkin = Angelico; Halo = Aureola; Bestial Manifestation = Manifestazione Bestiale; Nimble Hooves = Zoccoli Agili; Skillful Tail = Coda Abile; Blessed Blood (Nephilim) = Sangue Benedetto; Extraplanar Supplication = Supplica Extraplanare; Divine Wings = Ali Divine; Divine Countermeasures = Contromisure Divine; Eternal Wings (Nephilim) = Ali Eterne; Divine Declaration = Dichiarazione Divina.

---

## 2. Background

33 uguali, 7 diversi, 0 dubbi, 507 assenti. Prova per tutti: attributi, abilità, Sapienza e talento di abilità concessi.

### Diversi

| Inglese | Oggi | Wiki |
|---|---|---|
| Animal Whisperer | Ammaliatore di Animali | Addestratore di Animali |
| Warrior | Guerriero | Combattente |
| Farmhand | Bracciante | Contadino |
| Field Medic | Medico da Campo | Infermiere Militare |
| Tinker | Stagnino | Inventore Eccentrico |
| Laborer | Lavoratore | Manovale |
| Street Urchin | Monello di Strada | Teppistello |

### Uguali

Acolyte = Accolito; Acrobat = Acrobata; Artisan = Artigiano; Artist = Artista; Barrister = Avvocato; Bandit = Bandito; Hunter = Cacciatore; Bounty Hunter = Cacciatore di Taglie; Charlatan = Ciarlatano; Raised by Belief = Cresciuto nella Fede; Criminal = Criminale; Cultist = Cultista; Cook = Cuoco; Detective = Detective; Martial Disciple = Discepolo Marziale; Emissary = Emissario; Herbalist = Erborista; Hermit = Eremita; Scout = Esploratore; Gambler = Giocatore d'Azzardo; Gladiator = Gladiatore; Guard = Guardia; Fortune Teller = Indovino; Teacher = Insegnante; Entertainer = Intrattenitore; Sailor = Marinaio; Merchant = Mercante; Miner = Minatore; Noble = Nobile; Nomad = Nomade; Barkeep = Oste; Prisoner = Prigioniero; Scholar = Studioso.

---

## 3. Tratti

157 uguali, 48 diversi, 0 dubbi, 236 assenti. Prova per tutti: la pagina `Tratti` descrive l'effetto di ogni tratto.

Altri 21 tratti della wiki non esistono nell'app (piani, insediamenti, `mounted`, `venomous`): high-gravity, low-gravity, city, erratic, finite, subjective-gravity, strange-gravity, immeasurable, metamorphic, metropolis, microgravity, mounted, town, portable, flowing, unbounded, timeless, sentient, static, venomous, village.

### Diversi

| Inglese | Oggi | Wiki |
|---|---|---|
| apex | Apice | Apex |
| rogue | Ladro | Canaglia |
| changeling | Cangiante | Changeling |
| comfort | Comoda | Confortevole |
| contact | Da contatto | Contatto |
| daemon | Daemon | Dàimon |
| razing | Demolizione | Demolitrice |
| disarm | Disarmo | Disarmare |
| unarmed | Senz'armi | Disarmato |
| fey | Fata | Fatato |
| witch | Strega | Fattucchiere |
| hex | Maleficio | Fattura |
| injury | Da ferita | Ferimento |
| focus | Focalizzazione | Focalizzato |
| general | Generale | Generico |
| forceful | Vigorosa | Impeto |
| subtle | Celato | Inavvertibile |
| incarnate | Incarnato | Incarnazione |
| thrown | Da lancio | Lancio |
| spellshape | Plasmaggio | Magimorfico |
| manipulate | Manipolare | Maneggiare |
| polymorph | Polimorfismo | Metamorfosi |
| deadly | Letale | Micidiale |
| consumable | Consumabile | Monouso |
| morph | Trasformazione | Morfosi |
| concealable | Occultabile | Nascondibile |
| fiend | Immondo | Nefando |
| nephilim | Nefilim | Nephilim |
| monitor | Monitor | Osservatore |
| flourish | Sfoggio | Ostentazione |
| volley | Raffica | Parabola |
| downtime | Intermezzo | Pausa |
| primal | Primordiale | Primevo |
| mindless | Privo di mente | Privo di Intelletto |
| propulsive | Propulsiva | Propulsivo |
| backswing | Colpo di ritorno | Recupero |
| lineage | Lignaggio | Retaggio |
| unholy | Empio | Sacrilego |
| trip | Sgambetto | Sbilanciare |
| scrying | Scrutamento | Scrutare |
| minion | Tirapiedi | Servitore |
| splash | Schizzo | Spargimento |
| sweep | Spazzata | Spazzare |
| reckless | Temerario | Spericolato |
| shove | Spinta | Spingere |
| attached | Attaccato | Unita |
| plant | Pianta | Vegetale |
| backstabber | Pugnalata alle spalle | Vile |

### Uguali

two-hand = A Due Mani; aberration = Aberrazione; skill = Abilità; finesse = Accurata; acid = Acido; water = Acqua; aquatic = Acquatico; agile = Agile; aiuvarin = Aiuvarin; alchemical = Alchemico; amphibious = Anfibio; angel = Angelo; animal = Animale; awakened-animal = Animale Risvegliato; arcane = Arcano; archetype = Archetipo; archon = Arconte; air = Aria; artifact = Artefatto; athamaru = Athamaru; attack = Attacco; aura = Aura; azata = Azata; wand = Bacchetta; bulwark = Baluardo; barbarian = Barbaro; bard = Bardo; staff = Bastone; beast = Bestia; bomb = Bomba; catalyst = Catalizzatore; celestial = Celestiale; centaur = Centauro; cleric = Chierico; companion = Compagno; composition = Composizione; common = Comune; concentrate = Concentrazione; consecration = Consacrazione; summon = Convocazione; construct = Costrutto; dedication = Dedizione; demon = Demone; devil = Diavolo; dinosaur = Dinosauro; divine = Divino; dragon = Drago; dromaar = Dromaar; druid = Druido; elemental = Elementale; electricity = Elettricità; elf = Elfo; elixir = Elisir; emotion = Emozione; expandable = Espandibile; exploration = Esplorazione; ethereal = Etereo; summoned = Evocato; extradimensional = Extradimensionale; fatal = Fatale; flexible = Flessibile; fortune = Fortuna; force = Forza; cold = Freddo; fungus = Fungo; fire = Fuoco; rage = Furia; twin = Gemella; giant = Gigante; jousting = Giostra; gnome = Gnomo; goblin = Goblin; healing = Guarigione; fighter = Guerriero; halfling = Halfling; duergar = Hryngar; illusion = Illusione; inhaled = Inalato; incapacitation = Incapacitazione; detection = Individuazione; haunt = Infestazione; ingested = Ingerito; graft = Innesto; intelligent = Intelligente; invested = Investito; wood = Legno; leshy = Leshy; linguistic = Linguistico; grapple = Lotta; light = Luce; magical = Magico; wizard = Mago; disease = Malattia; cursed = Maledetto; curse = Maledizione; werecreature = Mannaro; free-hand = Mano Libera; merfolk = Marinide; mechanical = Meccanico; hag = Megera; ooze = Melma; mental = Mentale; metal = Metallo; minotaur = Minotauro; monk = Monaco; death = Morte; move = Movimento; multiclass = Multiclasse; mutagen = Mutageno; dwarf = Nano; uncommon = Non Comune; nonlethal = Non Letale; undead = Non Morto; occult = Occulto; olfactory = Olfattivo; oil = Olio; shadow = Ombra; orc = Orco; darkness = Oscurità; parry = Parata; fear = Paura; scroll = Pergamena; reach = Portata; stance = Posizione; possession = Possessione; potion = Pozione; prediction = Predizione; press = Pressione; precious = Prezioso; ranger = Ranger; rare = Raro; revelation = Rivelazione; noisy = Rumorosa; holy = Sacro; sanctified = Santificato; secret = Segreto; misfortune = Sfortuna; sleep = Sonno; sonic = Sonoro; spirit = Spirito; structure = Struttura; surki = Surki; talisman = Talismano; teleportation = Teletrasporto; earth = Terra; trap = Trappola; cantrip = Trucchetto; auditory = Uditivo; human = Umano; humanoid = Umanoide; unique = Unico; poison = Veleno; versatile = Versatile; virulent = Virulento; visual = Visivo; vitality = Vitalità; void = Vuoto.

---

## 4. Archetipi, Dedizioni e i loro talenti

53 uguali, 125 diversi, 1 dubbio, 2031 talenti assenti. Sulla wiki ci sono solo le otto Dedizioni multiclasse di Player Core e gli otto archetipi de L'Ululato della Natura.

Per «X Dedication» la forma è «Dedizione del/della X».

### Diversi

| Inglese | Oggi | Wiki | Prova |
|---|---|---|---|
| **Bardo** | | | |
| Basic Bard Spellcasting | Lancio di Incantesimi Base del Bardo | Novizio di Incantesimi da Bardo | L4 |
| Occult Breadth | Ampiezza Occulta | Apertura Occulta | L8 |
| Expert Bard Spellcasting | Lancio di Incantesimi Esperto del Bardo | Esperto di Incantesimi da Bardo | L12 |
| Master Bard Spellcasting | Lancio di Incantesimi Maestro del Bardo | Maestro di Incantesimi da Bardo | L18 |
| Basic Muse's Whispers | Sussurri della Musa di Base | Sussurri della Musa Base | L4 |
| Counter Perform | Controesibirsi | Contro Esibirsi | L6 |
| **Canaglia** | | | |
| Rogue Dedication | Dedizione del Ladro | Dedizione della Canaglia | L2 |
| Basic Trickery | Trucchi di Base | Raggiro Base | L4 |
| Advanced Trickery | Trucchi Avanzati | Raggiro Avanzato | L6 |
| Evasiveness | Elusività | Elusione | L12 |
| **Chierico** | | | |
| Basic Dogma | Dogma di Base | Dogma Base | L4 |
| Basic Cleric Spellcasting | Lancio di Incantesimi Base del Chierico | Novizio di Incantesimi da Chierico | L4 |
| Divine Breadth | Ampiezza Divina | Apertura Divina | L8 |
| Expert Cleric Spellcasting | Lancio di Incantesimi Esperto del Chierico | Esperto di Incantesimi da Chierico | L12 |
| Master Cleric Spellcasting | Lancio di Incantesimi Maestro del Chierico | Maestro di Incantesimi da Chierico | L18 |
| **Druido** | | | |
| Basic Druid Spellcasting | Lancio di Incantesimi Base del Druido | Novizio di Incantesimi da Druido | L4 |
| Primal Breadth | Ampiezza Primordiale | Apertura Primeva | L8 |
| Expert Druid Spellcasting | Lancio di Incantesimi Esperto del Druido | Esperto di Incantesimi da Druido | L12 |
| Master Druid Spellcasting | Lancio di Incantesimi Maestro del Druido | Maestro di Incantesimi da Druido | L18 |
| Basic Wilding | Selvatichezza di Base | Rusticità Base | L4 |
| Advanced Wilding | Selvatichezza Avanzata | Rusticità Avanzata | L6 |
| **Fattucchiere** | | | |
| Witch Dedication | Dedizione della Strega | Dedizione del Fattucchiere | L2 |
| Basic Witchcraft | Stregoneria di Base | Malia Base | L4 |
| Advanced Witchcraft | Stregoneria Avanzata | Malia Avanzata | L6 |
| Basic Witch Spellcasting | Lancio di Incantesimi Base della Strega | Novizio di Incantesimi da Fattucchiere | L4 |
| Patron's Breadth | Ampiezza del Patrono | Apertura del Patrono | L8 |
| Expert Witch Spellcasting | Lancio di Incantesimi Esperto della Strega | Esperto di Incantesimi da Fattucchiere | L12 |
| Master Witch Spellcasting | Lancio di Incantesimi Maestro della Strega | Maestro di Incantesimi da Fattucchiere | L18 |
| **Guerriero** | | | |
| Basic Maneuver | Manovra di Base | Manovra Base | L4 |
| Diverse Weapon Expert | Esperto di Armi Varie | Esperto di Varie Armi | L12 |
| **Mago** | | | |
| Basic Arcana | Arcana di Base | Arcano Base | L4 |
| Advanced Arcana | Arcana Avanzata | Arcano Avanzato | L6 |
| Basic Wizard Spellcasting | Lancio di Incantesimi Base del Mago | Novizio di Incantesimi da Mago | L4 |
| Arcane Breadth | Ampiezza Arcana | Apertura Arcana | L8 |
| Expert Wizard Spellcasting | Lancio di Incantesimi Esperto del Mago | Esperto di Incantesimi da Mago | L12 |
| Master Wizard Spellcasting | Lancio di Incantesimi Maestro del Mago | Maestro di Incantesimi da Mago | L18 |
| **Ranger** | | | |
| Basic Hunter's Trick | Trucco del Cacciatore di Base | Trucco del Cacciatore Base | L4 |
| Master Spotter (Ranger) | Osservatore Maestro (Ramingo) | Maestro Avvistatore | L12 |
| **Winged Warrior** | | | |
| Winged Warrior Dedication | Dedizione del Guerriero Alato | Dedizione del Combattente Alato | F |
| Battering Wings | Ali Percuotenti | Battere le Ali | L4 |
| Gusting Spell | Incantesimo Ventoso | Planata Incantata | L4 |
| Wing Bounce | Rimbalzo d'Ala | Rimbalzo d'Ali | L4 |
| Sunbird Glare | Sguardo dell'Uccello del Sole | Splendore della Nettarinia | L6 |
| Wing Shove | Spinta d'Ala | Spinta d'Ali | L8 |
| Cratering Drop | Caduta Crateriforme | Schiantare al Suolo | L14 |
| Redirecting Draft | Corrente Deviante | Corrente Deflettente | L10 |
| Falcon Swoop | Picchiata del Falco | Picchiata del Falcone | L10 |
| Smooth Hover | Librarsi Dolcemente | Fluttuazione Agevole | L12 |
| Bombing Run | Passaggio di Bombardamento | Bombardamento Aereo | L14 |
| Sonic Strafe | Mitragliata Sonora | Volo Sonico | L16 |
| **Thlipit Contestant** | | | |
| Lassoing Lash | Frustata con Lazo | Lazo Sferzante | L4 |
| Fly Swat | Schiaffo alla Mosca | Scacciamosche | L4 |
| Snap Falling Fruit | Afferrare il Frutto Cadente | Afferrare Frutto in Caduta | L6 |
| Powerful Lash | Frustata Potente | Sferzata Potente | L6 |
| Tail Guard | Guardia della Coda | Coda di Guardia | L8 |
| Slurp Up | Risucchiare | Lingua Ingollante | L8 |
| Levered Swing | Fendente a Leva | Sferzata Oscillante | L8 |
| Slingshot Maneuver | Manovra della Fionda | Manovra a Fionda | L10 |
| Reflexive Grapple | Afferrare Riflesso | Riflessi da Lotta | L12 |
| Whirling Clobber | Randellata Vorticosa | Picchiaggio Vorticante | L16 |
| **Swarmkeeper** | | | |
| Aphet Flash | Lampo di Aphet | Lampo Aphetico | L4 |
| Pyre Ant Sting | Puntura della Formica di Pira | Punture Velenose | L4 |
| Sportlebore Choke | Stretta dello Sportlebore | Sciame Strozzante | L8 |
| Carried with the Swarm | Trasportato dallo Sciame | Via con lo Sciame | L8 |
| Buzzing Death Cicadas | Cicale della Morte Ronzante | Cicadelle della Morte Ronzanti | L12 |
| Expanded Swarm | Sciame Esteso | Espansione dello Sciame | L14 |
| **Clawdancer** | | | |
| Clawdancer Dedication | Dedizione del Danzartigli | Dedizione del Danzartiglio | F |
| Dashing Pounce | Balzo Scattante | Artigliata in Salto | L4 |
| Claw Snag | Presa degli Artigli | Artiglio Afferrante | L4 |
| Talon Sweep | Spazzata degli Artigli | Spazzata di Grinfia | L4 |
| Hindquarter Kick | Calcio Posteriore | Calcio Artigliato | L6 |
| Abscission Shards | Schegge di Recisione | Frammenti di Escissione | L6 |
| Wheeling Grab | Presa Roteante | Presa Rotante | L6 |
| Spinning Stand | Posizione Rotante | Rialzata Rotante | L6 (dubbio 3) |
| Tear Tendons | Strappare i Tendini | Strappare Tendini | L8 |
| Hunting Snag | Trappola da Caccia | Acchiappare la Preda | L10 |
| Claw and Talon Flow | Flusso di Artigli e Ghermi | Flusso di Artigli e Grinfie | L12 |
| Precise Hooks | Ganci Precisi | Uncini Precisi | L14 |
| **Wild Mimic** | | | |
| Wild Mimic Dedication | Dedizione del Mimo Selvaggio | Dedizione dell'Imitatore Selvaggio | F |
| Ferocity Mimicry | Mimetismo della Ferocia | Imitazione di Ferocia | L4 |
| Rend Mimicry | Imitazione dello Squarcio | Imitazione di Squartamento | L4 |
| Wild Speech | Linguaggio Selvaggio | Dialogo Selvaggio | L6 |
| Primal Proportions | Proporzioni Primordiali | Proporzioni Primeve | L6 |
| Petrifying Gaze Mimicry | Imitazione dello Sguardo Pietrificante | Imitazione di Sguardo Pietrificante | L10 |
| Trample Mimicry | Mimica del Calpestio | Imitazione Travolgente | L10 |
| Roar Mimicry | Imitazione del Ruggito | Imitazione di Ruggito | L12 |
| Pounce Mimicry | Imitazione dell'Assalto | Imitazione di Balzo | L14 |
| **Werecreature** | | | |
| Werecreature Dedication | Dedizione della Creatura Mutaforma | Dedizione del Mannaro | F |
| Beastkin Resilience | Resilienza Bestiale | Resilienza Teriomorfica | L4 |
| Feral Senses | Sensi Ferini | Sensi Ferali | L4 |
| Pack Attack | Attacco di Branco | Attacco in Branco | L6 |
| Feeding Frenzy | Frenesia Alimentare | Frenesia Famelica | L6 |
| Plague Rat | Ratto della Peste | Ratto Pestilenziale | L6 |
| Death Roll | Avvitamento Mortale | Rotolata Mortale | L6 |
| Rushing Boar | Cinghiale Impetuoso | Scatto del Cinghiale | L6 |
| Antler Rush | Carica con le Corna | Scatto Incornante | L6 |
| Fearful Symmetry | Simmetria Terrificante | Simmetria Spaventosa | L6 |
| Bear Hug (Werecreature) | Abbraccio dell'Orso (Mutaforma) | Stritolamento dell'Orso | L6 |
| Cornered Animal | Animale Messo alle Strette | Animale in Trappola | L8 |
| You Don't Smell Right | Non Sai di Buono | Hai uno Strano Odore | L8 |
| Feral Mending | Riparazione Ferina | Rammendo Ferale | L8 |
| Feral Lunge | Affondo Ferino | Allungo Ferale | L10 |
| Dire Growth | Crescita Terribile | Crescita Primeva | L10 |
| Feral Toss | Lancio Ferino | Lancio Ferale | L10 |
| Feral Scramble | Scompiglio Ferino | Scalata Ferale | L10 |
| Touch of Lunacy | Tocco della Follia | Strazio Lunare | L10 |
| Undying Beast | Bestia Immortale | Bestia Imperitura | L12 |
| Shared Tide | Marea Condivisa | Corrente Condivisa | L12 |
| Pouncing Transformation | Trasformazione Balzante | Trasformazione in Balzo | L12 |
| Scarred Hide | Pelle Cicatrizzata | Pelle Sfregiata | L14 |
| **Ostilli Host** | | | |
| Ostilli Host Dedication | Dedizione dell'Ospite Ostilli | Dedizione dell'Ospite Ostillare | F |
| Tactile Magic Feedback | Feedback Magico Tattile | Risposta Magica Tattile | L4 |
| Versatile Mutation | Mutazione Versatile | Versatilità Mutagena | L4 |
| Deflecting Pulse | Pulsazione Deviante | Pulsazione Deflettente | L6 |
| Cloaking Pulse | Pulsazione Occultante | Pulsazione Mascherante | L6 |
| Chaining Mutation | Mutazione Concatenata | Mutazione Concatenante | L8 |
| Spell Swallow | Inghiottire Incantesimo | Ingoiare Incantesimo | L10 |
| **Beastmaster** | | | |
| Beastmaster Dedication | Dedizione del Domatore | Dedizione del Signore delle Bestie | F |
| Mature Beastmaster Companion | Compagno Maturo del Domatore di Bestie | Compagno Adulto del Signore delle Bestie | L4 |
| Pack Takedown | Atterramento di Branco | Abbattimento in Branco | L20 |
| Sinking Jaws | Fauci Affondanti | Fauci Serrate | L10 |
| Sweeping Tail | Coda Spazzante | Spazzata con la Coda | L10 |
| Vicious Rend | Squarcio Feroce | Squartamento Feroce | L10 |
| Billowing Wings | Ali Ondeggianti | Folata d'Ali | L12 |
| Heightened Instincts | Istinti Intensificati | Istinti Affinati | L18 |

### Dubbi

| Inglese | Oggi | Wiki | Prova |
|---|---|---|---|
| Feathered Flechettes | Frecciette Impennate | Piume Taglienti | L6, ma la wiki lo dà al livello 8 (dubbio 1) |

### Uguali

**Multiclasse**: Bard Dedication = Dedizione del Bardo; Advanced Muse's Whispers = Sussurri della Musa Avanzati; Anthemic Performance = Esibizione Inneggiante; Sneak Attacker = Attaccante Furtivo; Skill Mastery = Maestria nelle Abilità; Uncanny Dodge = Schivata Prodigiosa; Cleric Dedication = Dedizione del Chierico; Advanced Dogma = Dogma Avanzato; Druid Dedication = Dedizione del Druido; Order Spell = Incantesimo dell'Ordine; Fighter Dedication = Dedizione del Guerriero; Reactive Striker = Colpitore Reattivo; Advanced Maneuver = Manovra Avanzata; Fighter Resiliency = Resilienza del Guerriero; Wizard Dedication = Dedizione del Mago; Arcane School Spell = Incantesimo della Scuola Arcana; Ranger Dedication = Dedizione del Ranger; Ranger Resiliency = Resilienza del Ranger; Advanced Hunter's Trick = Trucco del Cacciatore Avanzato.

**Winged Warrior**: Pluck from the Sky = Strappare dal Cielo; Thunderous Landing = Atterraggio Tonante.

**Thlipit Contestant**: Thlipit Contestant Dedication = Dedizione del Concorrente Thlipit; Spinning Release = Rilascio Rotante.

**Swarmkeeper**: Swarmkeeper Dedication = Dedizione del Custode dello Sciame; Weaver's Web = Ragnatela del Tessitore; Distracting Bites = Morsi Distraenti; Mobile Swarm = Sciame Mobile; Veil of Bugs = Velo di Insetti.

**Clawdancer**: Feline Dance = Danza Felina; Springboard = Trampolino; Storm of Claws = Tempesta di Artigli.

**Wild Mimic**: Electrogenesis = Elettrogenesi; Environmental Adaptability = Adattabilità Ambientale; Emergency Regeneration = Rigenerazione d'Emergenza.

**Werecreature**: Animal Fleetness = Velocità Animale; Echolocation = Ecolocalizzazione; Terrifying Transformation = Trasformazione Terrificante; Wings of the Moon = Ali della Luna; Rapid Hybridization = Ibridazione Rapida; Force of Nature = Forza della Natura.

**Ostilli Host**: Soothing Pulse = Pulsazione Lenitiva; Propulsive Mutation = Mutazione Propulsiva; Deadly Mutation = Mutazione Letale; Spraying Mutation = Mutazione Spruzzante; Cellular Reconstruction = Ricostruzione Cellulare.

**Beastmaster**: Lead the Pack = Guidare il Branco; Spirit of the Beast = Spirito della Bestia; Nature's Precision = Precisione della Natura; Bestial Protection = Protezione Bestiale; Tenacious Endurance = Resistenza Tenace; Pack Movement = Movimento di Branco; Running Kick = Calcio in Corsa; Ferocious Charge = Carica Feroce.

---

## 5. Classi

301 uguali, 375 diversi, 1 dubbio. Assenti: 14 classi (Campione, Barbaro, Stregone, Alchimista, Investigatore, Oracolo, Spadaccino, Magus, Evocatore, Psichico, Taumaturgo, Inventore, Pistolero, Cineticista e le successive non hanno pagina; del Monaco ci sono solo alcuni talenti) e 1772 talenti.

### Classe, privilegi, sottoclassi: diversi

Prova: per i nomi delle classi `F`; per i privilegi il livello nella tabella della classe e l'effetto; per le sottoclassi l'elenco intero e l'effetto.

| Inglese | Oggi | Wiki |
|---|---|---|
| **Canaglia** | | |
| Rogue | Ladro | Canaglia |
| Rogue's Racket | Racket del Ladro | Racket della Canaglia |
| Scoundrel | Canaglia | Furfante |
| Ruffian | Rissoso | Picchiatore |
| Mastermind | Mente Criminale | Stratega |
| Surprise Attack | Attacco a Sorpresa | Attacco Improvviso |
| Deny Advantage | Negare il Vantaggio | Negare Vantaggio |
| Debilitating Strikes | Colpi Debilitanti | Colpo Debilitante |
| Rogue Resilience | Resilienza del Ladro | Resilienza della Canaglia |
| Rogue Expertise | Esperienza del Ladro | Esperienza della Canaglia |
| Greater Rogue Reflexes | Riflessi del Ladro Maggiori | Riflessi della Canaglia Superiori |
| Perception Legend | Leggenda in Percezione | Percezione Leggendaria |
| Master Tricks | Trucchi Maestri | Trucchi Magistrali |
| Greater Weapon Specialization | Specializzazione con le Armi Maggiore | Specializzazione con le Armi Superiore |
| **Chierico** | | |
| Cleric Spellcasting | Incantesimi del Chierico | Lanciare Incantesimi da Chierico |
| Divine Font | Fonte Divina | Sorgente Divina |
| Cloistered Cleric | Chierico Chiuso | Ecclesiastico |
| Warpriest | Guerriero Sacro | Soldato della Fede |
| Perception Expertise | Esperienza in Percezione | Percezione Esperta |
| **Druido** | | |
| Druid Spellcasting | Incantesimi del Druido | Lanciare Incantesimi da Druido |
| Wildsong | Canto Selvaggio | Selvocanto |
| Wild Willpower | Forza di Volontà Selvaggia | Volontà Selvaggia |
| Primal Hierophant | Ierofante Primordiale | Ierofante Primevo |
| **Fattucchiere** | | |
| Witch | Strega | Fattucchiere |
| Witch Spellcasting | Incantesimi della Strega | Lanciare Incantesimi da Fattucchiere |
| Hexes | Malefici | Fatture |
| Wilding Steward | Custode Selvaggio | Attendente Selvatico |
| Devourer of Decay | Divoratore del Decadimento | Divoratore di Putrescenza |
| Spinner of Threads | Tessitore di Fili | La Filatrice |
| The Inscribed One | L'Iscritto | L'Inscritto |
| Starless Shadow | Ombra Senza Stelle | Notte Senza Stelle |
| Ripple in the Deep | Onda nel Profondo | Ondulazione nelle Profondità |
| Whisper of Wings | Sussurro di Ali | Sussurro d'Ali |
| Lesson of Wild Speech | Lezione del Parlato Selvaggio | Lezione del Discorso Selvaggio |
| Lesson of Fervor's Grasp | Lezione della Presa del Fervore | Lezione della Morsa del Fervore |
| Lesson of the Hungry Scavenger | Lezione dello Spazzino Affamato | Lezione dello Spazzino Vorace |
| Familiar of Parasitic Might | Famiglio del Potere Parassitario | Famiglio della Forza Parassitica |
| Lesson of Fate's Vicissitudes | Lezione della Variabilità del Fato | Lezione delle Vicissitudini del Fato |
| Familiar of Flowing Script | Famiglio della Scrittura Fluttuante | Famiglio della Scrittura Fluente |
| Lesson of Night's Terrors | Lezione dei Terrori della Notte | Lezione dei Terrori Notturni |
| Familiar of Stalking Night | Famiglio della Notte Inseguitrice | Famiglio della Notte Pedinante |
| Familiar of Overwhelming Tides | Famiglio delle Maree Travolgenti | Famiglio delle Onde Soverchianti |
| Lesson of Strength's Impermanence | Lezione dell'Impermanenza della Forza | Lezione della Transitorietà della Forza |
| Familiar of Ongoing Misery | Famiglio della Miseria Continua | Famiglio della Miseria Permanente |
| Lesson of Winter's Chill | Lezione del Freddo Invernale | Lezione del Gelo Invernale |
| Familiar of Freezing Rime | Famiglio della Brina Gelante | Famiglio della Brina Congelante |
| Lesson of the Observed Sky | Lezione del Cielo Osservato | Lezione dell'Osservazione Celeste |
| Familiar of Nimble Flight | Famiglio del Volo Agile | Famiglio del Volo Leggiadro |
| Lesson of Mischief | Lezione della Malizia | Lezione della Birbanteria |
| Lesson of Decay | Lezione del Decadimento | Lezione della Decomposizione |
| Lesson of the Flock | Lezione del Gregge | Lezione dello Stormo |
| **Guerriero** | | |
| Bravery | Coraggio | Audacia |
| Fighter Weapon Mastery | Maestria con le Armi del Guerriero | Maestria con le Armi da Guerriero |
| Battlefield Surveyor | Osservatore del Campo di Battaglia | Osservare il Campo di Battaglia |
| Combat Flexibility | Flessibilità in Combattimento | Versatilità in Combattimento |
| Weapon Legend | Leggenda con le Armi | Combattente Leggendario |
| Improved Flexibility | Flessibilità Migliorata | Versatilità Migliorata |
| Versatile Legend | Leggenda Versatile | Versatilità Leggendaria |
| **Mago** | | |
| Wizard Spellcasting | Incantesimi del Mago | Lanciare Incantesimi Arcani |
| Drain Bonded Item | Prosciugare l'Oggetto Legato | Scaricare Oggetto Legato |
| Improved Familiar Attunement | Sintonia Migliorata con il Famiglio | Armonizzazione Migliorata con il Famiglio |
| Staff Nexus | Nesso del Bastone | Legame del Bastone |
| Spell Substitution | Sostituzione di Incantesimo | Rimpiazzo di Incantesimi |
| Experimental Spellshaping | Plasmaggio Sperimentale | Sperimentazione Magimorfica |
| Archwizard's Spellcraft | Arte Magica dell'Arcimago | Sapienza Arcana dell'Arcimago |
| School of Ars Grammatica | Scuola di Ars Grammatica | Scuola dell'Ars Grammatica |
| School of Protean Form | Scuola della Forma Proteiforme | Scuola della Forma Protean |
| School of Battle Magic | Scuola della Magia da Battaglia | Scuola della Magia Bellica |
| School of Civic Wizardry | Scuola della Magia Civica | Scuola della Magia Civile |
| **Ranger** | | |
| Outwit | Superare in Astuzia | Astuzia Superiore |
| Flurry | Fitta | Raffica |
| Will Expertise | Esperienza in Volontà | Volontà Esperta |
| Ranger Weapon Expertise | Esperienza con le Armi del Ranger | Esperienza con le Armi da Ranger |
| Nature's Edge | Vantaggio della Natura | Vantaggio Naturale |
| Warden's Endurance | Resistenza del Custode | Resistenza del Guardiano |
| Unimpeded Journey | Viaggio Senza Ostacoli | Viaggio Senza Impedimenti |
| Weapon Mastery | Maestria con le Armi | Maestria con le Armi da Guerra |
| Greater Natural Reflexes | Riflessi Naturali Maggiori | Riflessi Naturali Superiori |
| Masterful Hunter | Cacciatore Magistrale | Cacciatore Superbo |
| Swift Prey | Preda Veloce | Prontezza del Cacciatore |

### Talenti di classe: diversi

| Inglese | Oggi | Wiki | Prova |
|---|---|---|---|
| **Canaglia** | | | |
| Twin Feint | Finta Gemella | Doppia Finta | L1 |
| Twin Distraction | Distrazione Gemella | Doppia Distrazione | L4 |
| Overextending Feint | Finta Eccessiva | Finta Sovraesposta | L1 |
| Plant Evidence | Piantare Prove | Piazzare Prove | L1 |
| Nimble Roll | Capriola Agile | Rotolata Agile | L8 |
| Trap Finder | Scopritore di Trappole | Scova Trappole | L1 |
| Strong Arm | Braccio Forte | Braccia Forti | L2 |
| Clever Gambit | Stratagemma Astuto | Mossa Ingegnosa | L2 |
| Brutal Beating | Pestaggio Brutale | Percosse Brutali | L2 |
| Dread Striker | Colpitore Terrificante | Aggressore Terrificante | L4 |
| Poison Weapon | Arma Avvelenata | Avvelenare Arma | L4 |
| Improved Poison Weapon | Arma Avvelenata Migliorata | Avvelenare Arma Migliorato | L8 |
| Scout's Warning | Avviso dell'Esploratore | Avvertimento dell'Esploratore | L4 |
| The Harder They Fall | Più Cadono Più Forti | Caduta Rovinosa | L4 |
| Head Stomp | Calpestare la Testa | Piedi in Testa | L4 |
| Mug | Aggressione | Rapinare | L4 |
| Sabotage | Sabotaggio | Sabotare | L4 |
| Scoundrel's Surprise | Sorpresa della Canaglia | Sorpresa del Furfante | L4 |
| Analyze Weakness | Analizzare il Punto Debole | Analizzare Debolezza | L6 |
| Skirmish Strike | Colpo di Scaramuccia | Colpo in Movimento | L6 |
| Sly Disarm | Disarmo Furtivo | Disarmo Astuto | L6 |
| Watch Your Back | Guarda le Spalle | Guardati le Spalle | L6 |
| Far Throw | Lancio a Distanza | Lancio Lontano | L6 |
| Anticipate Ambush | Anticipare l'Imboscata | Prevedere Imboscata | L6 |
| Gang Up | Fare Squadra | Rissa | L6 |
| Predictive Purchase (Rogue) | Acquisto Predittivo (Ladro) | Acquisto Profetico | L8 |
| Implausible Purchase (Rogue) | Acquisto Improbabile (Ladro) | Acquisto Inverosimile | L18 |
| Sly Striker | Colpitore Furtivo | Aggressore Scaltro | L8 |
| Impossible Striker | Colpitore Impossibile | Aggressore Impossibile | L20 |
| Bullseye | Centro Perfetto | Colpire nel Segno | L8 |
| Opportune Backstab | Pugnalata Opportuna | Colpo a Tradimento | L8 |
| Tactical Entry | Ingresso Tattico | Entrata Tattica | L8 |
| Swipe Souvenir | Furto di Ricordo | Furto di Souvenir | L8 |
| Sidestep | Scarto Laterale | Passo Laterale | L8 |
| Ricochet Stance (Rogue) | Posizione del Rimbalzo (Ladro) | Posizione da Rimbalzo | L8 |
| Ricochet Feint | Finta a Rimbalzo | Finta Rimbalzante | L12 |
| Delay Trap | Ritardare la Trappola | Ritardare Trappola | L8 |
| Vicious Debilitations | Debilitazioni Viziose | Debilitazioni Severe | L10 |
| Sneak Adept | Esperto di Furtività | Specialista della Furtività | L10 |
| Felling Shot | Tiro Abbattente | Abbattere con un Colpo | L12 |
| Bloody Debilitation | Debilitazione Sanguinosa | Debilitazione Sanguinaria | L12 |
| Spring from the Shadows | Balzo dalle Ombre | Scattare Fuori dalle Ombre | L12 |
| Defensive Roll | Capriola Difensiva | Attutire il Colpo | L14 |
| Instant Opening | Apertura Istantanea | Fugace Apertura | L14 |
| Leave an Opening | Lasciare un Varco | Lasciare un'Apertura | L14 |
| Sense the Unseen | Percepire l'Invisibile | Percepire l'Inosservato | L14 |
| Stay Down! | Resta Giù! | Stai Giù! | L14 |
| Perfect Distraction | Distrazione Perfetta | Diversivo Perfetto | L16 |
| Reactive Distraction | Distrazione Reattiva | Reazione Diversiva | L20 |
| Cognitive Loophole | Scappatoia Cognitiva | Espediente Cognitivo | L16 |
| Cloud Step | Passo tra le Nuvole | Leggero Come una Nuvola | L16 |
| Blank Slate | Mente Sgombra | Punto Cieco | L16 |
| Swift Elusion | Elusione Rapida | Scappatoia Rapida | L16 |
| Dispelling Slice | Fendente Dissolvente | Taglio Dissolvente | L16 |
| Powerful Sneak | Furtività Potente | Attacco Furtivo Possente | L18 |
| Implausible Infiltration | Infiltrazione Improbabile | Infiltrazione Incredibile | L18 |
| Hidden Paragon | Modello Nascosto | Paradigma di Furtività | L20 |
| **Chierico** | | | |
| Divine Castigation | Castigazione Divina | Castigo Divino | L1 |
| Castigating Weapon | Arma Punitiva | Arma del Castigo | L10 |
| Domain Initiate | Iniziato al Dominio | Iniziato del Dominio | L1 |
| Harming Hands | Mani Dannose | Mani Strazianti | L1 |
| Premonition of Avoidance | Premonizione di Evasione | Presentimento di Elusione | L1 |
| Shared Avoidance | Evasione Condivisa | Elusione Condivisa | L10 |
| Deadly Simplicity | Semplicità Mortale | Semplicità Letale | L1 |
| Warpriest's Armor | Armatura del Guerriero Sacerdote | Armatura del Soldato della Fede | L2 |
| Communal Healing | Guarigione Comunitaria | Guarigione Condivisa | L2 |
| Emblazon Armament | Blasonare l'Armamento | Icona Guerresca | L2 |
| Emblazon Energy | Blasonare l'Energia | Icona dell'Energia | L8 |
| Emblazon Antimagic | Blasonare l'Antimagia | Icona dell'Antimagia | L12 |
| Sap Life | Succhiare la Vita | Prosciugare Vita | L2 |
| Versatile Font | Fonte Versatile | Sorgente Versatile | L2 |
| Panic the Dead | Far Panico ai Morti | Spaventare Non Morti | L2 |
| Restorative Strike | Colpo Ristorativo | Colpo Rinvigorente | L4 |
| Directed Channel | Canalizzazione Mirata | Incanalare Direzionale | L4 |
| Channel Smite | Colpo Canale | Incanalare Punizione | L4 |
| Raise Symbol | Alzare il Simbolo | Innalzare Simbolo | L4 |
| Sapping Symbol | Simbolo Prosciugante | Simbolo Indebolente | L12 |
| Sacred Ground | Terreno Sacro | Terreno Consacrato | L4 |
| Divine Rebuttal | Replica Divina | Obiezione Divina | L6 |
| Cast Down | Abbattere | Scagliare a Terra | L6 |
| Cremate Undead | Cremare i Non Morti | Cremare Non Morti | L8 |
| Surging Focus | Concentrazione Impetuosa | Focalizzazione Impetuosa | L8 |
| Zealous Rush | Carica Zelante | Fretta Zelante | L8 |
| Restorative Channel | Canale Restitutivo | Incanalare Rinvigorente | L8 |
| Sanctify Armament | Santificare l'Armamento | Santificare Arma | L8 |
| Lasting Armament | Armamento Duraturo | Santificare Arma Durevole | L14 |
| Replenishment of War | Rifornimento di Guerra | Sostegno in Battaglia | L10 |
| Shared Replenishment | Rigenerazione Condivisa | Sostegno Condiviso | L12 |
| Swift Banishment | Esilio Rapido | Esilio Repentino | L14 |
| Improved Swift Banishment | Esilio Rapido Migliorato | Esilio Repentino Migliorato | L18 |
| Fast Channel | Canale Veloce | Incanalare Rapido | L14 |
| Channeling Block | Blocco dell'Incanalamento | Parata Incanalante | L14 |
| Premonition of Clarity | Premonizione di Chiarezza | Presentimento di Lucidità | L14 |
| Shared Clarity | Chiarezza Condivisa | Lucidità Condivisa | L18 |
| Eternal Bane | Maledizione Eterna | Anatema Eterno | L16 |
| Divine Apex | Apice Divino | Apex Divino | L18 |
| Echoing Channel | Canalizzazione Echeggiante | Incanalare Echeggiante | L18 |
| Maker of Miracles | Fattore di Miracoli | Artefice di Miracoli | L20 |
| Spellshape Channel | Canalizzazione di Forma Magica | Incanalare Magimorfico | L20 |
| Avatar's Audience | Udienza dell'Avatar | Udienza con l'Avatar | L20 |
| **Druido** | | | |
| Mature Animal Companion (Druid) | Compagno Animale Maturo (Druido) | Compagno Animale Adulto | L4 |
| Primal Howl | Urlo Primordiale | Ululato Primevo | L10 |
| Instinctive Support | Sostegno Istintivo | Supporto Istintivo | L6 |
| Form Control | Controllo della Forma | Controllare Forma | L4 |
| Soaring Shape | Forma del Volo | Forma Alata | L8 |
| True Shapeshifter | Vero Mutaforma | Mutaforma Puro | L20 |
| Ferocious Shape | Forma Ferocie | Forma Feroce | L8 |
| Too Much to Swallow | Troppo da Ingoiare | Boccone Indigesto | L16 |
| Monstrosity Shape | Forma di Mostro | Forma Mostruosa | L16 |
| Widen Spell | Incantesimo Ampliato | Incantesimi Ampliati | L1 |
| Storm Born | Nato dalla Tempesta | Nato nella Tempesta | L1 |
| Order Explorer | Esploratore degli Ordini | Esploratore di Ordini | L2 |
| Call of the Wild | Chiamata del Selvaggio | Richiamo della Natura | L2 |
| Primal Summons | Evocazione Primordiale | Evocazioni Primeve | L12 |
| Forest Passage | Passo Forestiero | Avanzata nel Bosco | L4 |
| Elemental Summons | Evocazione Elementale | Evocazioni Elementali | L4 |
| Snowdrift Spell | Incantesimo Nevicata | Incantesimo Nevoso | L4 |
| Brutal Crush | Schiacciamento Brutale | Schianto Brutale | L4 |
| Rip and Tear | Squarciare e Lacerare | Squarcia e Strappa | L4 |
| Creature Comforts | Comodità della Creatura | Trasformazione Confortante | L4 |
| Storm Retribution | Retribuzione della Tempesta | Castigo della Tempesta | L6 |
| Current Spell | Incantesimo della Corrente | Incantesimi Fluenti | L6 |
| Grown of Oak | Quercia Matura | Robustezza della Quercia | L6 |
| Toppling Transformation | Trasformazione Abbattente | Trasformazione Dislocante | L6 (dubbio 5) |
| Fey Caller | Evocatore Fatato | Emulo dei Fatati | L8 |
| Deimatic Display | Display Spaventoso | Esibizione di Minaccia | L8 |
| Raise Menhir | Solleva Menhir | Innalzare Menhir | L8 |
| Floral Restoration | Restauro Flora | Reviviscenza Floreale | L8 |
| Wind Caller | Evocatore del Vento | Signore del Vento | L8 |
| Overwhelming Energy | Energia Travolgente | Energia Soverchiante | L10 |
| Thunderclap Spell | Tuono Fragoroso | Incantesimo Tonante | L10 |
| Healing Transformation | Trasformazione Guaritrice | Trasformazione Curativa | L10 |
| Cleansing Transformation | Trasformazione Purificatrice | Trasformazione Purificante | L14 |
| Primal Focus | Focalizzazione Primordiale | Focalizzazione Primeva | L12 |
| Garland Spell | Ghirlanda di Incantesimi | Incantesimo Vegetale | L12 |
| Defensive Dismissal | Respingere Difensiva | Interruzione Difensiva | L12 |
| Wandering Oasis | Oasi Errante | Oasi Vagante | L12 |
| Timeless Nature | Natura Senza Tempo | Natura Perpetua | L14 |
| Impaling Briars | Spine di Rosa Spina | Rovi Acuminati | L16 |
| Uplifting Winds | Venti Sollevanti | Venti Ascensionali | L12 (dubbio 4) |
| Primal Aegis | Egida Primordiale | Egida Primeva | L18 |
| Ley Line Conduit | Condotto di Linea Ley | Attingere alle Linee Temporanee | L20 (dubbio 8) |
| Hierophant's Power | Potere dell'Ierofante | Potere dello Ierofante | L20 |
| **Fattucchiere** | | | |
| Witch's Armaments | Armamenti della Strega | Armamenti del Fattucchiere | L1 |
| Sympathetic Strike | Colpo Empatico | Colpo Simpatetico | L4 |
| Wild Witch's Armaments | Armamenti della Strega Selvaggia | Armamenti del Fattucchiere Selvaggio | L6 |
| Witch's Bottle | Ampolla della Strega | Bottiglia del Fattucchiere | L8 |
| Double, Double | Doppio, Doppio | Al Raddoppio | L10 |
| Cackle | Risata Sguaiata | Risata Beffarda | L1 |
| Scatter Swarm | Sciame Disperso | Disperdere Sciame | L2 |
| Conceal Spell | Celare Incantesimo | Incantesimi Celati | L2 |
| Basic Lesson | Lezione di Base | Lezione Base | L2 |
| Familiar's Language | Linguaggio del Famiglio | Lingua del Famiglio | L2 |
| Portents of the Haruspex | Presagi dell'Aruspice | Portenti dell'Aruspice | L4 |
| Witch's Charge | Carica della Strega | Protégé del Fattucchiere | L6 |
| Witch's Communion | Comunione della Strega | Comunione del Fattucchiere | L10 |
| Murksight | Vista Oscura | Vista Tenebrosa | L8 |
| Hex Focus | Concentrazione del Maleficio | Fatture Focalizzate | L12 |
| Coven Spell | Incantesimo del Covo | Incantesimo di Congrega | L12 |
| Witch's Broom | Scopa della Strega | Scopa del Fattucchiere | L12 |
| Siphon Power | Risucchio di Potere | Risucchiare Potere | L16 |
| Patron's Claim | Richiesta del Patrono | Rivendicazione del Patrono | L18 |
| Split Hex | Maledizione Divisa | Scindere Fattura | L18 |
| Witch's Hut | Capanna della Strega | Capanna del Fattucchiere | L20 |
| Hex Master | Maestro dei Malefici | Maestro delle Fatture | L20 |
| **Guerriero** | | | |
| Snagging Strike | Colpo Unghie | Colpo di Disturbo | L1 |
| Exacting Strike | Colpo Esigente | Colpo Incisivo | L1 |
| Vicious Swing | Colpo Vizioso | Colpo Violento | L1 |
| Furious Focus | Concentrazione Furiosa | Rabbia Focalizzata | L6 |
| Graceful Poise | Portamento Aggraziato | Compostezza Aggraziata | L16 |
| Point Blank Stance | Posizione a Breve Gittata | Posizione da Tiro Ravvicinato | L1 |
| Reactive Shield | Scudo Reattivo | Reagire con lo Scudo | L1 |
| Combat Assessment | Valutazione in Combattimento | Valutazione di Battaglia | L1 |
| Combat Grab | Presa da Combattimento | Afferrare in Combattimento | L2 |
| Lunge | Affondo | Allungo | L2 |
| Lunging Stance | Posizione dell'Affondo | Posizione d'Allungo | L12 |
| Blade Brake | Freno della Lama | Arma Frenante | L2 |
| Lightning Swap | Scambio Fulmineo | Cambio Fulmineo | L2 |
| Rebounding Toss | Lancio di Rimbalzo | Lancio Rimbalzante | L2 |
| Aggressive Block | Blocco Aggressivo | Parata Aggressiva | L2 |
| Powerful Shove | Spinta Potente | Spinta Poderosa | L4 |
| Flinging Shove | Spinta Scagliante | Spinta Impetuosa | L12 |
| Dueling Parry | Parata da Duello | Parata del Duellante | L2 |
| Dueling Riposte | Replica di Duello | Risposta del Duellante | L8 |
| Improved Dueling Riposte | Risposta da Duello Migliorata | Risposta del Duellante Migliorata | L12 |
| Guiding Riposte | Risposta Guidata | Risposta e Riposizionamento | L14 |
| Dueling Dance (Fighter) | Danza del Duello (Guerriero) | Danza del Duellante | L12 |
| Sleek Reposition | Riposizionamento Fluido | Riposizionamento Rapido | L2 |
| Shielded Stride | Passo Schermato | Avanzata Protetta | L4 |
| Quick Reversal | Inversione Rapida | Capovolgimento Rapido | L4 |
| Barreling Charge | Carica Rotolante | Carica Sfrecciante | L4 |
| Overpowering Charge | Carica Sopraffacente | Carica Irresistibile | L10 |
| Swipe | Sferzata | Fendente Poderoso | L4 |
| Slam Down | Schianto a Terra | Gettare a Terra | L4 |
| Crashing Slam | Schianto Devastante | Gettare a Terra Migliorato | L10 |
| Improved Twin Riposte (Fighter) | Doppia Risposta Migliorata (Guerriero) | Risposta Gemella Migliorata | L14 |
| Parting Shot | Colpo d'Addio | Tiro di Commiato | L4 |
| Double Shot | Colpo Doppio | Tiro Doppio | L4 |
| Triple Shot | Colpo Triplo | Tiro Triplo | L6 |
| Multishot Stance | Posizione del Multiplo Colpo | Posizione da Tiro Multiplo | L16 |
| Advanced Weapon Training | Addestramento Armi Avanzate | Addestramento con le Armi Avanzate | L6 |
| Advantageous Assault | Assalto Vantaggioso | Assalto da Opportunista | L6 |
| Dazing Blow | Colpo Stordente | Botta Frastornante | L6 |
| Revealing Stab | Pugnalata Rivelatrice | Ferita Rivelatrice | L6 |
| Disarming Stance | Posizione del Disarmo | Posizione da Disarmo | L6 |
| Ricochet Stance (Fighter) | Posizione del Rimbalzo (Guerriero) | Posizione da Rimbalzo | L6 |
| Reflexive Shield | Scudo Riflesso | Prontezza con lo Scudo | L6 |
| Improved Reflexive Shield | Scudo Riflesso Migliorato | Prontezza con lo Scudo Migliorata | L16 |
| Shatter Defenses | Frantumare le Difese | Sbaragliare Difese | L6 |
| Shield Warden | Guardiano dello Scudo | Scudo del Guardiano | L6 |
| Positioning Assault | Assalto Posizionale | Assalto Riposizionante | L8 |
| Felling Strike | Colpo Abbattente | Atterrare con un Colpo | L8 |
| Resounding Bravery | Coraggio Risonante | Audacia Fragorosa | L8 |
| Quick Shield Block | Blocco Rapido con lo Scudo | Parare con lo Scudo Rapido | L8 |
| Mobile Shot Stance | Posizione del Tiro Mobile | Posizione da Tiro in Movimento | L8 |
| Fearsome Brute | Bruto Temibile | Bruto Spaventoso | L10 |
| Certain Strike | Colpo Certo | Colpo Sicuro | L10 |
| Cut From the Air | Tagliare dall'Aria | Deviazione in Volo | L10 |
| Smash from the Air | Schianto dall'Alto | Annientamento in Volo | L18 |
| Disarming Twist | Torsione Disarmante | Diversivo con Disarmo | L10 |
| Agile Grace | Grazia Agile | Grazia Scattante | L10 |
| Flinging Charge | Carica Scagliante | Lancio in Carica | L10 |
| Disruptive Stance | Posizione Dirompente | Posizione del Disturbatore | L10 |
| Mirror Shield | Scudo a Specchio | Scudo Riflettente | L10 |
| Brutal Finish | Finale Brutale | Assalto Brutale | L12 |
| Dashing Strike | Colpo Scattante | Attacco Rapido | L12 |
| Paragon's Guard | Guardia del Paragone | Guardia Ineguagliabile | L12 |
| Whirlwind Strike | Colpo Turbine | Colpo Turbinante | L14 |
| Desperate Finisher | Finalizzatore Disperato | Mossa Disperata | L14 |
| Master of Many Styles | Maestro di Molti Stili | Maestro dei Molti Stili | L16 |
| Two-Weapon Flurry | Raffica a Due Armi | Raffica con Due Armi | L14 |
| Guiding Finish | Finale Guidato | Riposizionamento Guidato | L14 |
| Overwhelming Blow | Colpo Travolgente | Colpo Soverchiante | L16 |
| Impossible Volley | Salva Impossibile | Parabola Impossibile | L18 |
| Boundless Reprisals | Rappresaglie Senza Limiti | Rappresaglie Inesauribili | L20 |
| Weapon Supremacy | Supremazia Armi | Supremazia con le Armi | L20 |
| Ultimate Flexibility | Flessibilità Suprema | Versatilità Suprema | L20 |
| **Mago** | | | |
| Spellbook Prodigy | Prodigio del Grimorio | Lettore Prodigioso | L1 |
| Nonlethal Spell | Incantesimo Non Letale | Incantesimi Non Letali | L2 |
| Spell Protection Array | Schiera di Protezione Magica | Cerchio di Protezione Magica | L4 |
| Linked Focus | Focalizzazione Collegata | Focalizzazione Connessa | L4 |
| Call Wizardly Tools | Richiamare Strumenti da Mago | Richiamare Oggetti da Mago | L4 |
| Irresistible Magic | Magia Irresistibile | Incantesimi Inarrestabili | L6 |
| Split Slot | Slot Diviso | Scindere Slot | L6 |
| Form Retention | Mantenimento della Forma | Conservare la Forma | L8 |
| Scroll Adept | Adepto delle Pergamene | Cultore delle Pergamene | L10 |
| Clever Counterspell | Controincantesimo Astuto | Controincantesimo Ingegnoso | L12 |
| Forcible Energy | Energia Forzata | Energia Violenta | L12 |
| Keen Magical Detection | Individuazione Magica Acuta | Individuazione Magica | L12 |
| Magic Sense | Senso Magico | Percepire Magia | L12 |
| Secondary Detonation Array | Schiera di Detonazione Secondaria | Cerchio Detonante | L14 |
| Spell Tinker | Armeggio Magico | Armeggiare con gli Incantesimi | L16 |
| Infinite Possibilities | Possibilità Infinite | Infinite Possibilità | L18 |
| Reprepare Spell | Riprepara Incantesimo | Ripetere Preparazione | L18 |
| Second Thoughts | Ripensamenti | Secondo Lancio | L18 |
| Spell Combination | Combinazione di Incantesimi | Incantesimi Combinati | L20 |
| Spell Mastery | Maestria negli Incantesimi | Padronanza degli Incantesimi | L20 |
| Spellshape Mastery | Maestria della Forma Magica | Padronanza Magimorfica | L20 |
| **Monaco** | | | |
| Gorilla Pound | Pestone del Gorilla | Petto del Gorilla | L6 |
| Wolf Drag | Trascinamento del Lupo | Zanne del Lupo | L6 |
| Crane Flutter | Battito della Gru | Battito d'Ali della Gru | L6 |
| Tiger Slash | Fendente della Tigre | Taglio della Tigre | L6 |
| **Ranger** | | | |
| Crossbow Ace | Asso della Balestra | Asso con la Balestra | L1 |
| Monster Warden | Guardiano dei Mostri | Protezione dai Mostri | L2 |
| Master Monster Hunter | Maestro Cacciatore di Mostri | Cacciatore di Mostri Magistrale | L10 |
| Companion's Cry | Grido del Compagno | Richiamo del Compagno | L4 |
| Mature Animal Companion (Ranger) | Compagno Animale Maturo (Ramingo) | Compagno Animale Adulto | L6 |
| Masterful Companion | Compagno Maestro | Compagno Superbo | L18 |
| Twin Takedown | Abbattimento Gemello | Doppio Assalto | L1 |
| Initiate Warden | Iniziato Guardiano | Guardiano Iniziato | L1 |
| Masterful Warden | Guardiano Maestro | Guardiano Magistrale | L6 |
| Hunted Shot | Colpo Cacciato | Tiro del Cacciatore | L1 |
| Favored Terrain | Terreno Favorito | Terreno Prescelto | L2 |
| Terrain Master | Maestro del Terreno | Padronanza dei Terreni | L8 |
| Disrupt Prey | Interrompi Preda | Interrompere la Preda | L4 |
| Favored Prey | Preda Favorita | Preda Prescelta | L4 |
| Running Reload | Ricarica in Corsa | Ricarica in Movimento | L4 |
| Far Shot | Tiro a Lunga Distanza | Tiro Lungo | L4 |
| Natural Conduit | Condotto Naturale | Tramite Naturale | L4 |
| Nature Prowler | Predatore della Natura | Predatore Naturale | L6 |
| Additional Recollection | Ricordo Extra | Reminiscenza Aggiuntiva | L6 |
| Snap Shot | Tiro Veloce | Tiro Improvviso | L6 |
| Warden's Boon | Dono del Custode | Dono del Guardiano | L8 |
| Deadly Aim | Mira Mortale | Mira Letale | L8 |
| Hazard Finder | Cerca Pericoli | Scopritore di Pericoli | L8 |
| Camouflage | Mimetismo | Mimetizzazione | L10 |
| Shadow Hunter | Cacciatore d'Ombre | Cacciatore Celato | L18 |
| Distracting Shot | Tiro Distraente | Colpo Distraente | L12 |
| Greater Distracting Shot | Tiro Distraente Superiore | Colpo Distraente Superiore | L16 |
| Second Sting | Secondo Pungiglione | Seconda Puntura | L12 |
| Warden's Guidance | Guida del Guardiano | Consiglio del Guardiano | L14 |
| Improved Twin Riposte (Ranger) | Doppia Risposta Migliorata (Ramingo) | Risposta Gemella Migliorata | L16 |
| Manifold Edge | Bordo Multiplo | Molteplici Vantaggi | L18 |
| Ultimate Skirmisher | Schermitore Supremo | Cacciatore Supremo | L20 |
| To the Ends of the Earth | Fino alla Fine della Terra | Fino ai Confini della Terra | L20 |

### Dubbi

| Inglese | Oggi | Wiki | Prova |
|---|---|---|---|
| Bonded Focus | Concentrazione Legata | Localizzazione Legata | L14 (dubbio 2) |

### Uguali: classe, privilegi, sottoclassi

**Canaglia**: Thief = Ladro; Sneak Attack = Attacco Furtivo; Weapon Tricks = Trucchi con le Armi; Perception Mastery = Percezione Magistrale; Evasive Reflexes = Riflessi Evasivi; Weapon Specialization = Specializzazione con le Armi; Light Armor Expertise = Esperienza con le Armature Leggere; Double Debilitation = Doppia Debilitazione; Agile Mind = Mente Agile; Light Armor Mastery = Maestria con le Armature Leggere; Master Strike = Colpo Magistrale.

**Chierico**: Cleric = Chierico; Deity = Divinità; Doctrine = Dottrina; Resolute Faith = Fede Risoluta; Reflex Expertise = Riflessi Esperti; Divine Defense = Difesa Divina; Miraculous Spell = Incantesimo Miracoloso.

**Druido**: Druid = Druido; Anathema (Druid) = Anatema; Druidic Order = Ordine Druidico; Animal Order = Ordine Animale; Leaf Order = Ordine della Foglia; Untamed Order = Ordine Selvaggio; Storm Order = Ordine della Tempesta; Shield Block = Parare con lo Scudo; Voice of Nature = Voce della Natura; Fortitude Expertise = Tempra Esperta; Expert Spellcaster = Incantatore Esperto; Weapon Expertise = Esperienza con le Armi; Medium Armor Expertise = Esperienza con le Armature Medie; Master Spellcaster = Incantatore Magistrale; Legendary Spellcaster = Incantatore Leggendario.

**Fattucchiere**: Patron = Patrono; Familiar (Witch) = Famiglio; Magical Fortitude = Tempra Magica; Defensive Robes = Vesti Difensive; Will of the Pupil = Volontà dell'Allievo; Patron's Gift = Dono del Patrono; Faith's Flamekeeper = Custode della Fiamma della Fede; The Resentment = Il Risentimento; Silence in Snow = Silenzio nella Neve; Familiar of Keen Senses = Famiglio dei Sensi Acuti; Familiar of Restored Spirit = Famiglio dello Spirito Restaurato; Familiar of Balanced Luck = Famiglio della Fortuna Bilanciata; Lesson of Glyph's Supremacy = Lezione della Supremazia del Glifo; Lesson of Surface and Seas = Lezione della Superficie e dei Mari; Lesson of Elements = Lezione degli Elementi; Lesson of Protection = Lezione della Protezione; Lesson of Dreams = Lezione dei Sogni; Lesson of Life = Lezione della Vita; Lesson of Vengeance = Lezione della Vendetta; Lesson of Snow = Lezione della Neve; Lesson of Shadow = Lezione dell'Ombra; Lesson of the Shark = Lezione dello Squalo; Lesson of Death = Lezione della Morte; Lesson of Renewal = Lezione del Rinnovamento.

**Guerriero**: Fighter = Guerriero; Reactive Strike = Colpo Reattivo; Battle Hardened = Temprato dalla Battaglia; Armor Expertise = Esperienza con le Armature; Fighter Expertise = Esperienza del Guerriero; Tempered Reflexes = Riflessi Temprati; Armor Mastery = Maestria con le Armature.

**Mago**: Wizard = Mago; Arcane School = Scuola Arcana; Arcane Bond = Legame Arcano; Arcane Thesis = Tesi Arcana; Spell Blending = Fusione di Incantesimi; Prodigious Will = Volontà Prodigiosa; School of the Boundary = Scuola del Confine; School of Mentalism = Scuola del Mentalismo; School of Unified Magical Theory = Scuola della Teoria Magica Unificata.

**Ranger**: Ranger = Ranger; Hunt Prey = Cacciare la Preda; Hunter's Edge = Vantaggio del Cacciatore; Precision = Precisione; Trackless Journey = Viaggio Senza Tracce; Natural Reflexes = Riflessi Naturali; Ranger Expertise = Esperienza del Ranger; Medium Armor Mastery = Maestria con le Armature Medie.

### Uguali: talenti di classe

**Canaglia**: Tumble Behind (Rogue) = Capriola alle Spalle; Nimble Dodge = Schivata Agile; Nimble Strike = Colpo Agile; You're Next = Sei il Prossimo; Underhanded Assault = Assalto Subdolo; Unbalancing Blow = Colpo Sbilanciante; Quick Draw = Estrazione Rapida; Distracting Feint = Finta Distraente; Mobility = Mobilità; Reactive Pursuit = Inseguimento Reattivo; Predictable! = Prevedibile!; Twist the Knife = Girare il Coltello; Light Step = Passo Leggero; Shove Down = Spingere a Terra; Blind-Fight = Combattere alla Cieca; Inspired Stratagem = Stratagemma Ispirato; Methodical Debilitations = Debilitazioni Metodiche; Precise Debilitations = Debilitazioni Precise; Tactical Debilitations = Debilitazioni Tattiche; Fantastic Leap = Balzo Fantastico; Critical Debilitation = Debilitazione Critica; Reactive Interference = Interferenza Reattiva; Preparation = Preparazione; Reconstruct the Scene = Ricostruire la Scena.

**Chierico**: Advanced Domain = Dominio Avanzato; Deity's Protection = Protezione della Divinità; Shield of Faith = Scudo della Fede; Healing Hands = Mani Guaritrici; Magic Hands = Mani Magiche; Rapid Response = Risposta Rapida; Ebb and Flow = Flusso e Riflusso; Rebounding Smite = Punizione di Rimbalzo; Divine Infusion = Infusione Divina; Divine Weapon = Arma Divina; Selective Energy = Energia Selettiva; Martyr = Martire; Void Siphon = Risucchio del Vuoto; Heroic Recovery = Recupero Eroico; Domain Focus = Focalizzazione del Dominio; Defensive Recovery = Recupero Difensivo; Fortunate Relief = Sollievo Fortunato; Eternal Blessing = Benedizione Eterna; Remediate = Rimediare; Inviolable = Inviolabile; Miraculous Possibility = Possibilità Miracolosa; Avatar's Protection = Protezione dell'Avatar.

**Druido**: Verdant Weapon = Arma Verdeggiante; Pristine Weapon = Arma Incontaminata; Animal Companion = Compagno Animale; Incredible Companion (Druid) = Compagno Incredibile; Specialized Companion (Druid) = Compagno Specializzato; Side by Side (Druid) = Fianco a Fianco; Animal Empathy = Empatia Animale; Plant Empathy = Empatia Vegetale; Leshy Familiar = Famiglio Leshy; Untamed Form = Forma Selvaggia; Perfect Form Control = Controllo Perfetto della Forma; Anthropomorphic Shape = Forma Antropomorfa; Insect Shape = Forma di Insetto; Dragon Shape = Forma di Drago; Reactive Transformation = Trasformazione Reattiva; Elemental Shape = Forma Elementale; Plant Shape = Forma Vegetale; Order Magic = Magia dell'Ordine; Enhanced Familiar = Famiglio Potenziato; Poison Resistance = Resistenza al Veleno; Leshy Familiar Secrets = Segreti del Famiglio Leshy; Misty Transformation = Trasformazione Nebbiosa; Invoke Disaster = Invocare Disastro; Explosive Metamorphosis = Metamorfosi Esplosiva; Verdant Metamorphosis = Metamorfosi Verdeggiante; Sow Spell = Seminare Incantesimo; Towering Transformation = Trasformazione Torreggiante.

**Fattucchiere**: Cauldron = Calderone; Counterspell (Prepared) = Controincantesimo; Reflect Spell = Riflettere Incantesimo; Rites of Convocation = Riti di Convocazione; Ceremonial Knife = Coltello Cerimoniale; Greater Lesson = Lezione Superiore; Stitched Familiar = Famiglio Cucito; Incredible Familiar = Famiglio Incredibile; Spirit Familiar (Witch) = Famiglio Spirituale; Major Lesson = Lezione Maggiore; Patron's Presence = Presenza del Patrono; Rites of Transfiguration = Riti di Trasfigurazione; Patron's Truth = Verità del Patrono.

**Guerriero**: Sudden Charge = Carica Improvvisa; Double Slice = Doppio Taglio; Intimidating Strike = Colpo Intimidatorio; Brutish Shove = Spinta Brutale; Assisting Shot = Tiro di Supporto; Dual-Handed Assault = Assalto a Due Mani; Twin Parry = Parata Gemella; Twin Riposte = Risposta Gemella; Twinned Defense (Fighter) = Difesa Gemella; Guardian's Deflection (Fighter) = Deviazione del Guardiano; Disorienting Opening = Apertura Disorientante; Sudden Leap = Balzo Improvviso; Incredible Aim = Mira Incredibile; Incredible Ricochet = Rimbalzo Incredibile; Tactical Reflexes = Riflessi Tattici; Debilitating Shot = Tiro Debilitante; Determination = Determinazione; Opening Stance = Posizione di Apertura; Savage Critical = Critico Selvaggio.

**Mago**: Familiar = Famiglio; Energy Ablation = Ablazione Energetica; Bespell Strikes = Colpi Incantati; Explosive Arrival = Arrivo Esplosivo; Convincing Illusion = Illusione Convincente; Bond Conservation = Conservazione del Legame; Advanced School Spell = Incantesimo di Scuola Avanzato; Knowledge is Power (Wizard) = La Conoscenza È Potere; Superior Bond = Legame Superiore; Scintillating Spell = Incantesimo Scintillante; Archwizard's Might = Potenza dell'Arcimago.

**Monaco**: Gorilla Stance = Posizione del Gorilla; Wolf Stance = Posizione del Lupo; Crane Stance = Posizione della Gru; Tiger Stance = Posizione della Tigre.

**Ranger**: Monster Hunter = Cacciatore di Mostri; Legendary Monster Hunter = Cacciatore di Mostri Leggendario; Animal Companion (Ranger) = Compagno Animale; Incredible Companion (Ranger) = Compagno Incredibile; Specialized Companion (Ranger) = Compagno Specializzato; Side by Side (Ranger) = Fianco a Fianco; Advanced Warden = Guardiano Avanzato; Peerless Warden = Guardiano Impareggiabile; Animal Empathy (Ranger) = Empatia Animale; Hunter's Aim = Mira del Cacciatore; Legendary Shot = Tiro Leggendario; Animal Strength = Forza Animale; Swift Tracker = Segugio Rapido; Stealthy Companion = Compagno Furtivo; Warden's Step = Passo del Guardiano; Penetrating Shot = Tiro Penetrante; Double Prey = Doppia Preda; Shared Prey = Preda Condivisa; Triple Threat = Tripla Minaccia; Warden's Focus = Focalizzazione del Guardiano; Warden's Reload = Ricarica del Guardiano; Impossible Flurry = Raffica Impossibile; Perfect Shot = Tiro Perfetto.

**Bardo**: tutti i 77 talenti della wiki sono già allineati. 54 sono in `docs/report/nomi-lotto2.md`; gli altri 23 erano già uguali e quel report non li elenca: Martial Performance = Esibizione Marziale; Hymn of Healing = Inno di Guarigione; Emotional Push = Spinta Emotiva; Courageous Advance = Avanzata Coraggiosa; Zoophonic Composition = Composizione Zoofonica; In Tune = In Sintonia; Defensive Coordination = Coordinazione Difensiva; Combat Reading = Lettura in Combattimento; Triple Time = Tempo Triplo; Symphony of the Muse = Sinfonia della Musa; Eclectic Skill = Abilità Eclettica; Accompany = Accompagnamento; Ears of the Forest = Orecchie della Foresta; Courageous Assault = Assalto Coraggioso; Shared Assault = Assalto Condiviso; Unusual Composition = Composizione Insolita; Quickened Casting = Lancio Accelerato; Triumphant Inspiration = Ispirazione Trionfante; Earworm = Tormentone; Eternal Composition = Composizione Eterna; Pack Performance = Esibizione di Branco; All in My Head = Tutto nella Mia Testa; Discordant Voice = Voce Discordante.

---

## 6. Termini del personaggio

30 uguali, 27 diversi, 0 dubbi. La pagina `Glossario` è vuota: i termini vengono dal testo delle altre pagine.

### Diversi

| Inglese | Oggi | Wiki | Prova |
|---|---|---|---|
| heritage | Retaggio | Lignaggio | creazione del personaggio, pagine delle stirpi |
| versatile heritage | Retaggio versatile | Lignaggio Versatile | pagina `Lignaggi Versatili` |
| lineage | Lignaggio | Retaggio | pagina `Tratti`, talenti dei lignaggi versatili |
| attribute | Caratteristica | Attributo | creazione del personaggio |
| attribute modifier | modificatore di caratteristica | modificatore di attributo | creazione del personaggio |
| attribute boost | Aumento di caratteristica | Aumento di Attributo | pagine delle stirpi |
| attribute flaw | Difetto di caratteristica | Difetto di Attributo | pagine delle stirpi |
| key attribute | Caratteristica chiave | Attributo Chiave | pagine delle classi |
| alternate ancestry boosts | Aumenti alternativi | Aumenti della Stirpe Alternativi | creazione del personaggio |
| untrained | non addestrato | Senza Addestramento | pagine delle classi, `Abilità` |
| status bonus | bonus di stato | bonus di status | pagina `Fattucchiere` (dubbio 9) |
| status penalty | penalità di stato | penalità di status | pagina `Fattucchiere` (dubbio 9) |
| spell rank | Rango | grado | pagina `Chierico`: «slot incantesimo di 2° grado» |
| Bulk | Ingombro | Volume | collegamento alla pagina `Volume` nella pagina `Tratti` (dubbio 9) |
| spellbook | grimorio | Libro degli Incantesimi | pagina `Mago` |
| hex | maleficio | fattura | pagina `Fattucchiere` |
| spellshape | Plasmaggio | Magimorfico | pagina `Tratti` |
| primal | primordiale | primevo, primeva | pagine `Tratti` e `Druido` |
| unholy | Empio | Sacrilego | pagina `Tratti` |
| fiend | Immondo | Nefando | pagina `Tratti` |
| fey | Fata | Fatato | pagina `Tratti` |
| downtime | Intermezzo | Pausa | pagina `Tratti` |
| general feat | Talento Generale | Talento Generico | pagine delle classi |
| counteract | controbilanciare | Contrastare | pagina `Tratti` |
| splash | schizzo | spargimento | pagina `Tratti` |
| divine font | Fonte Divina | Sorgente Divina | pagina `Chierico` |
| mature (compagno animale) | maturo | adulto | pagine `Druido` e `Ranger` |

### Uguali

ancestry = stirpe; background = background; class = classe; class feature = privilegio di classe; trained = addestrato; expert = esperto; master = maestro; legendary = leggendario; circumstance bonus = bonus di circostanza; item bonus = bonus di oggetto; proficiency rank = grado di competenza; proficiency bonus = bonus di competenza; class DC = CD di classe; saving throw = tiro salvezza; Hero Points = Punti Eroe; XP = PE; spell slot = slot incantesimo; flat check = prova semplice; darkvision = scurovisione; low-light vision = visione crepuscolare; tremorsense = percezione tellurica; wavesense = percezione delle onde; free boost = aumento libero; voluntary flaws = difetti volontari; spell DC = CD degli incantesimi; domain = dominio; sanctification = santificazione; anathema = anatema; favored weapon = arma preferita; holy = sacro.

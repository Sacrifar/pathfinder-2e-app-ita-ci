# Ricette del QA nel browser: Ladro, Bardo e ciò che è cambiato dal deploy

Base: `lavoro/migliorie-6`, `bb5ad1bcaf9b5ae2c8538140bfaa40eb5265ac09`. Ultimo deploy: `becd2811d`.

Sono ricette da eseguire. Il QA 28 le ha eseguite nel browser su `88f0fb8ed`, salvo le parti che i report danno per non provabili, per esempio tre membri in G11, G12 e G17. Report: `qa-28-ladro.md`, `qa-28-ladro-codex.md`, `qa-28-bardo.md`, `qa-28-piano.md`, `qa-28-scheda.md`, `qa-28-telefono.md`, `qa-28-gm.md`, `qa-28-login.md`.

**Correzioni dopo il QA 28.** Cambiano L10, L12, L13, L20, L30, B12, B21, B22, B24, B25, B28, S14, S24, T30, M21, G11, G12, G17 e G19. In L1, L23 e L31 il testo è ora quello definitivo. **Delle righe corrette sono state riprovate nel browser solo L10, L20 e B28**, a 1440 e 375 in italiano: vedi «Come ho controllato gli attesi».

Gli attesi seguono anche due lotti, ora uniti: `5c3ba68d7` (testi dei racket, debilitazioni e Colpo Magistrale, `testi-racket-codex.md`) e `707531cae` («Poderosa +1» e ricerca coi nomi italiani di prima, `nomi-ricerca.md`).

## Come usarle

| Blocco | Area | Righe | Porta | Insieme a |
|---|---|---|---|---|
| 1 | Ladro (Canaglia) | 31 | una fra 5191-5196 | 2 e 3 |
| 2 | Bardo | 28 | una fra 5191-5196 | 1 e 3 |
| 3 | Piano, incantesimi, innati, altre classi | 28 | una fra 5191-5196 | 1 e 2 |
| 4 | Scheda al tavolo, zaino, nomi lunghi, stampa | 30 | una fra 5191-5196 | 5 e 6 |
| 5 | Telefono, finestre, tastiera, ricerca coi nomi di prima | 30 | una fra 5191-5196 | 4 e 6 |
| 6 | GM senza login, contenuti personalizzati, due schede | 27 | una fra 5191-5196 | 4 e 5 |
| 7 | Con login: sessione, tavolo, vendita divisa | 19 | GM 5181, giocatore 5182 | da solo |

- **Ordine.** Prima 1, 2 e 3, poi 4, 5 e 6, infine 7. In ogni blocco le righe più importanti sono in cima: se il tempo finisce, si taglia dal fondo. Conta il posto nella tabella, non il numero: le righe aggiunte dopo (L31, S29, S30, T27-T30) stanno accanto a quelle simili.
- **Stato separato.** Ogni sessione usa la propria porta e il proprio `profile`. Salvo «continua», ogni riga riparte dalla fixture originale (`openFixture(…, { replace: true })`). I blocchi 1-6 si fanno **senza login**.
- **Preparazione.** Dopo ogni cambio di ramo: `npm run generate:pf2e-data`, poi riavvio di Vite.
- **Durata.** Nei report dei QA passati non c'è il tempo di un blocco fatto a mano, quindi non lo stimo. Gli unici tempi misurati sono quelli automatici: `qa:lingua-layout` 757 s, `qa:flussi` 297 s con build riusata ([qa-parallelo.md](qa-parallelo.md)).

**Regole di lettura**

- **Larghezze.** «1440» = 1440×900. «375» = 375×812 sulla scheda **Nuova**, che è quella predefinita: barra Colpi, Azioni, Magia, Stato, Altro. Equipaggiamento, Abilità, Talenti, Creazione e livelli, Compagni, Forma, Iniziativa, Riposo e Profilo · Note stanno in «Altro».
- **Finestra di classe.** A 1440 clic sul nome della classe. A 375 Altro → «Privilegi e scelte di classe».
- **Colonna «Dove».** «Tutte» = 1440 IT, 1440 EN, 375 IT, 375 EN. In inglese i numeri sono gli stessi e a schermo non deve restare italiano.
- **Atteso comune a ogni riga.** Nessun errore in console, nessuno scorrimento orizzontale della pagina (`overflowX`), nessun testo tagliato, bersagli di almeno 44 px sul telefono.
- **`mutate`** è la ricetta in memoria di `openFixture`. Le fixture stanno in `scripts/qa/fixtures/`; qui il nome è senza `.json`.
- **Spunte.** Le spunte sul tiro si leggono nella finestra dei dadi. Dopo aver seminato un PG serve il giro di livello − e +, che `openFixture` fa da sé.
- **Nomi.** Sono quelli attuali, coi lotti dei nomi e del Ladro uniti.
- **Gravità**: quella da dare se la riga fallisce, con la scala del QA-PLAYBOOK. Se fallisce solo l'aspetto comune: media se impedisce l'uso, altrimenti bassa.

## Ladro e Bardo: che cosa è già coperto

`scripts/qa/certificazione.mjs` riproduce nel browser 57 PG (Ladro e Bardo) con i comandi di `copioneBrowser.ts`.

| Tema | Copione ripetibile | Altri strumenti | Scoperto, quindi qui |
|---|---|---|---|
| Creazione e piano dall'1 al 20 | sì: stirpe, background, classe, sottoclasse, scelte, aumenti, abilità, lingue, talenti | – | italiano, 375, cambio di sottoclasse a scheda fatta |
| Salvataggio e riapertura | sì, identici, senza `pageerror` | – | – |
| Livello | solo in salita | `qa:flussi` livelli, su altri PG | discesa e risalita con debilitazioni, libro e composizioni |
| Finestra del Ladro | solo la linguetta Racket (Stratega, Truffatore Mistico) | `qa:lingua-layout` ne guarda l'aspetto su un PG fisso, in IT | furtivo, debilitazioni, risorse, Vendicatore, Colpo Magistrale, tastiera |
| Tiri | no | `qa:flussi` colpo, su un guerriero | furtivo, spunte, Inno, incantesimi |
| Libro del Bardo | no | `qa:lingua-layout`: finestra ferma | preparare, togliere, cambiare, effetto sulla scheda |
| Composizioni e offerte | no | `qa:lingua-layout`: pannelli fermi | accendere, durare, sostituirsi, offrire |
| Distintivi | sì, la spunta | test DOM | lucchetto, contatore, area di tocco |
| Stampa | no | QF-15…18 su guerriero e chierico | Ladro e Bardo |
| Lingua e larghezza | solo EN a 1440 | `qa:lingua-layout` in IT | percorsi in EN a 375 |

## Blocco 1. Ladro

Q29 = `Q29-ladro-rissoso-L5` (Picchiatore, For 16, Des 19, Int 16, PF 58). LV9 = `QLV-05-ladro-L9`. CSS1 = `css1/CSS1-ladro-debilitazioni-L10`.

| # | Dove | Fixture e passi | Atteso | Gravità |
|---|---|---|---|---|
| L1 | Tutte | LV9 → finestra di classe → «Attacco Furtivo» → «Colpo Debilitante». Spunta «Indebolito 1». Sali al 10°, poi al 15°, spunta «+2d6 danni di precisione dai tuoi attacchi successivi». Scendi al 10°, risali al 15°. A ogni livello guarda anche le spunte del danno del Pugno | 9°: due voci, massimo 1, l'altra spenta. 10°: quattro voci (si aggiungono «Impreparato» e «+2d6…»), massimo 1. 15°: massimo 2, entrambe accese, e in più «Se ne applichi due insieme, rimuoverne una le rimuove entrambe.», che al 9° e al 10° non c'è. Di nuovo al 10°: vale solo «Indebolito 1». Al 15° tornano tutte e due. **Sul Pugno**: al 9° nessuna spunta da 2d6 di Debilitazioni Precise; dal 10° sempre **una sola**, spenta, anche se la casella dei 2d6 non è scelta. Mai nel pannello situazionale. Frase nella finestra, dal 10°: «Per un bersaglio già debilitato, trovi sempre i 2d6 tra le spunte dell'arma.» | alta |
| L2 | 1440 IT, 375 EN | Continua da L1 al 15°: Pugno → danno, spunta Attacco Furtivo, «Colpo Debilitante: Indebolito 1» e i 2d6; tira. Poi arma solo i 2d6, chiudi, torna nella finestra del Ladro, togli la scelta «+2d6…», riapri il Pugno, tira due volte | Attacco +25/+21/+17, danno 1d4+9. Furtivo 3d6 di precisione, più 2d6. La spunta si legge «+2d6 Precisione Debilitazioni Precise (solo se: Bersaglio marcato: Debilitazioni Precise)», in EN «+2d6 Precision Precise Debilitations (only if: Marked target: Precise Debilitations)». «Indebolito 1» è un promemoria e non cambia il totale. Tolta la scelta, la spunta armata resta accesa: primo tiro con «(+2d6 precisione Debilitazioni Precise)» una volta sola, secondo tiro senza | alta |
| L31 | Tutte | `Q06-ladro-presa-L16` con `addFeat(c,'Critical Debilitation',12)` e `addFeat(c,'Bloody Debilitation',12)` → Colpo Debilitante (massimo 2): spunta la critica (TS su Tempra) e il sanguinamento → Katana → critico con tutte le spunte, poi il pulsante del danno persistente | Katana +26, 1d6+10. Etichetta breve: «Debilitazione Critica – Tempra CD **35**, Rallentato 1/2 o Paralizzato», con «[Solo sul colpo critico]» (EN «Critical Debilitation – Fortitude DC 35, Slowed 1/2 or Paralyzed»). Non cambia il totale. C'è anche la spunta dei 2d6, una sola, benché non scelta. Sanguinamento a parte: «Danno persistente 3d6 sanguinamento - Debilitazione Sanguinaria», una volta sola e non raddoppiato dal critico. Il testo intero dei quattro gradi resta nella finestra del Ladro | alta |
| L3 | 1440 IT, 375 EN | Q29, `mutate`: `setSpec(c,'racket_thief')` e `addItem(c,'Shortsword',{hands:1})`. Spada Corta: attacco, danno con furtivo, critico | +13/+9/+5. Danno 1d6+4, con Destrezza. Furtivo 2d6. Il critico raddoppia tutta la somma, furtivo compreso | alta |
| L4 | 1440 IT, 375 IT | Q29 com'è: Katana a una mano, danno; poi a due mani, danno | Una mano: +12/+7/+2, 1d6+3, furtivo 2d6 offerto. Due mani: 1d10+3 e **nessun** furtivo, perché un'arma da guerra sopra il d6 è esclusa | alta |
| L5 | 1440 IT, 375 EN | Q29 → Armi, aggiungi e impugna una alla volta Mazza e Spada d'Arme → danno | Mazza (semplice, d6): 1d6+3, furtivo offerto. Spada d'Arme (da guerra, d8): 1d8+3, niente furtivo | alta |
| L6 | Tutte | `Q06-ladro-presa-L16`, senza racket → finestra di classe | Avviso «Non hai ancora scelto il Racket…» e «Scegli il Racket», che apre la scelta nel piano. «Attacco Furtivo» è usabile: 3d6 | media |
| L7 | Tutte | Q29, nel piano cambia il racket in Furfante → finestra, linguette Panoramica e Racket | Inganno e Diplomazia addestrati, Intimidazione non più. In tutte e due le linguette: «Quando usi Fintare con successo, il bersaglio è Impreparato contro i tuoi attacchi in mischia fino alla **fine** del tuo prossimo turno»; col critico «contro **tutti gli** attacchi in mischia fino alla fine del tuo prossimo turno». EN: «against all melee attacks until the end of your next turn». Mai «inizio», mai «tutti i tuoi attacchi» | media |
| L8 | 1440 IT, 375 EN | Q29, cambia il racket in Stratega → linguetta Racket → «Abilità aggiuntiva dello Stratega»: Arcano, poi Natura | Società addestrata, +10. Con Arcano: Arcano +10. Con Natura: Natura addestrata e Arcano non più. Il testo dice «Quando identifichi con successo una creatura usando Ricordare Conoscenze…», col critico «Impreparata contro i tuoi attacchi per 1 minuto», non solo in mischia | alta |
| L9 | 1440 IT, 375 EN | Q29 con `addItem(c,'Longsword',{hands:1})`. Racket → Vendicatore. Leggi la finestra, poi scegli Iomedae come divinità. Scrivi «Orco» in «Cacciare la Preda», aggiungi, rimuovi. Guarda le spunte della Spada d'Arme e del Pugno | Prima: avviso che serve una divinità, nessun furtivo sulla Spada d'Arme. Dopo: Spada d'Arme +12, 1d8+3, **col** furtivo 2d6, e il suo «solo se» nomina sia Impreparato sia la Preda. Sul Pugno il furtivo c'è sempre e non chiede la Preda. Il testo dice «devi designarlo come preda solo se l'arma preferita non è già ammessa». Prede attive 0/1 → 1/1 → 0/1. Al 2° la Dedizione del Vendicatore. Intimidazione, Religione e Furtività addestrate | alta |
| L10 | 1440 IT, 375 IT | `QFA-06-ladro-eldritch-trickster-L10` → Racket → tendina dell'archetipo. Poi la stessa fixture con `mutate`: `c.abilityBoosts.ancestry = ['dex','cha']` e `c.abilityBoosts.free = ['dex','cha','con','int']` → Bardo, chiudi, riapri, rimetti Mago | La tendina offre solo gli archetipi di cui il PG ha i prerequisiti. Fixture com'è (Car 10): voce vuota più 5, cioè Magus, Necromante, Psichico, Fattucchiere e Mago; niente Bardo, che chiede Carisma +2. Con Car 14: voce vuota più 9, si aggiungono Bardo, Oracolo, Stregone e Convocatore. Bardo resta alla riapertura, con la sua Dedizione al 1°. Con Mago torna la Dedizione del Mago concessa. Il testo del racket dice che si ignora solo il livello e che gli altri prerequisiti vanno soddisfatti | alta |
| L11 | 1440 IT, 375 EN | Q29 → piano, 1° livello, Aumenti di attributo → Classe: Forza al posto di Destrezza → Applica → Stampa | For 18, Des 18. CD di classe 21 sulla scheda e in stampa | alta |
| L12 | 1440 IT, 375 IT | Continua da L11: nel piano Picchiatore → Stratega. Riapri gli aumenti e premi Applica senza toccare altro | A 375 contatore 8/9. A 1440 il numero sull'icona è quanti aumenti **mancano**: «1». Anteprima: Des 19, Classe 1/1 con Destrezza proposta. Dopo Applica: Des 19; a 375 9/9, a 1440 il numero sparisce | alta |
| L13 | Tutte | CSS1 → Attacco Furtivo → Colpo Debilitante. Poi spunta la quarta e apri il danno della Katana | Quattro caselle, ognuna di almeno 44 px, che non si toccano. La quarta ora è più lunga e si legge fino in fondo: «Niente bonus di circostanza alla CA da Alzare lo Scudo o copertura minore/standard. Solo +2 da copertura maggiore o Andare in Copertura» (EN «…Only +2 from greater cover or Take Cover»). Altezze misurate nel QA 28: a 1440 44, 44, 44 e 60 px; a 375 la quarta va da 84 a 132 px secondo lingua e giro, quindi conta solo il minimo di 44. Sull'arma l'etichetta è breve: «Debilitazioni Metodiche – scudo e copertura (solo se: Impreparato)». Nessuna spunta da 2d6 di Debilitazioni Precise | bassa |
| L14 | 1440 IT, 375 EN | CSS1, sali al 19° → Attacco Furtivo | Furtivo 4d6. «**Colpo Magistrale**» («Master Strike») con CD di classe **40**. Il testo si legge per intero, con i quattro esiti, fino a «immune al tuo Colpo Magistrale per 1 giorno» («immune to your Master Strike for 1 day»). Pugno +30, 1d4+10 | alta |
| L15 | 1440 EN, 375 IT | `Q06-ladro-presa-L16`: sali al 17°, torna al 10°, leggi progressione e titolo della linguetta | 16°: 3d6. 17°: 4d6. 10°: 2d6. «Sbloccato» accanto a 1d6 (1°), 2d6 (5°), 3d6 (11°), 4d6 (17°) solo se il livello è raggiunto | media |
| L16 | 1440 IT, 375 EN | Q29 con `addFeat(c,'Poison Weapon',4)` → Panoramica → «Applica veleno» → danno della Katana → «Veleno esaurito» → Riposo lungo | 5/5 → 4/5. La spunta del veleno vale 1d4. Dopo il riposo 5/5 | alta |
| L17 | 1440 IT, 375 IT | LV9 con `addFeat(c,'Inspired Stratagem',8)` → Panoramica: + fino in fondo, segna gli alleati che l'hanno usato | Alleati 0/5 → 5/5, poi + spento. Gli «usati» non superano gli alleati. A zero il − è spento | media |
| L18 | 1440 IT, 375 EN | `QLV-18-ladro-magical-trickster-L3` → sali al 4°. Incantesimi, archetipo Mago: impara e prepara Combustione → tiro. Poi torna al 3° | 4°: attacco +8, danno a distanza 3d4, spunta «Attacco Furtivo (incantesimo)» 1d6. 3°: la spunta non c'è, il talento resta nel piano ma spento | alta |
| L19 | Tutte | `QFA-06-…-L10` → Menu → Regole varianti: accendi Archetipo Gratuito, guarda Incantesimi e piano, poi spegni | Accesa: uno slot per i gradi 1, 2 e 3; il talento del 4° è attivo; la Dedizione del Mago del 10° è l'unico doppione. Spenta: gli slot spariscono, la concessa del 1° resta | alta |
| L20 | 1440 IT, 375 IT | `QLV-18-…-L3` con `mutate`: `c.abilityBoosts.ancestry = ['dex','wis']` e `c.abilityBoosts.free = ['dex','wis','con','int']` (Sag 14: Animista chiede Saggezza +2) → Racket: Mago → Animista. Nel piano, 1°: Apparizione legata → Custode di Boschi e Giardini. Poi la stessa in Sintonia giornaliera, infine Nessuno | Tendina: voce vuota più 8 archetipi, fra cui Animista, che con la fixture com'è (Sag 10) non c'è. Con l'apparizione legata, in Incantesimi → «Aggiungi incantesimo» si trova Liana Intralciante, che prima non c'era; non si aggiunge da sola fra i trucchetti. Con la sintonia (a 1440 tendina nella riga, a 375 finestra): Sapienza (Agricoltura) e Sapienza (Erboristeria) addestrate. Con Nessuno spariscono | alta |
| L21 | 1440 IT, 375 EN | `Q45-ladro-trap-finder-undead-slayer-L4` → 4°, talento di abilità → Crossover Cognitivo di Kreighton → Arcano e Società | Un'abilità presa in una casella manca nell'altra. In Azioni: reazione con «Arcano ↔ Società» | media |
| L22 | 1440 IT, 375 IT | `bb1/BB1-ladro-concessi-L20` → Talenti, ripartendo ogni volta. «Rimuovi» su: (a) Dedizione del Duellante Aldori, (b) Addestramento Generico Avanzato del 13°, (c) quello del 17° | (a) sparisce solo la Sapienza dei duelli; Devil e Sailing restano leggendarie, Robustezza resta. (b) sparisce solo Robustezza. (c) sparisce solo la Sapienza della navigazione | alta |
| L23 | 1440 EN, 375 IT | `bb1/BB1-ladro-scelte-L1` → Addestramento abilità: Società e Natura, Applica. Riapri, togli Società, Applica, riapri. Poi Creazione → livello 1 → Racket: leggi i riassunti di Vendicatore e Truffatore Mistico | 0/9 → 2/9 → 1/9, con Natura ancora scelta. Vendicatore: «Contro la tua preda, alle armi ammesse per l'Attacco Furtivo si aggiunge quella preferita» e, fra le abilità, anche Furtività. Truffatore Mistico: «Puoi ignorare il prerequisito di livello, ma devi soddisfare tutti gli altri prerequisiti» | alta |
| L24 | 1440 IT, 375 IT | `DC2-guerriero-mago-L5` → seconda classe Canaglia, racket Picchiatore, poi Stratega → finestra di classe | Sotto il racket non c'è «Attributo chiave». La CD del Ladro usa Destrezza, quella del Guerriero Forza. «Meccaniche di classe» elenca le due classi | alta |
| L25 | 1440 IT, 375 EN | `FL6-guerriero-ladro-doppia-L6` → finestra della Canaglia, poi Pugno → danno | Furtivo 2d6 offerto. Pugno +14, 1d4+4. Niente «Colpo Debilitante» al 6° | media |
| L26 | Tutte | Q29 → Armi: Bomba di Colla (Inferiore), impugnala, apri il tiro. In Opzioni arma aggiungi 3 da fuoco, poi accendi «Inno di Coraggio» da +Bonus → Effetti. Togli l'extra | Prima: attacco sì, tre pulsanti del danno spenti, niente furtivo. Con l'extra: danno 3, furtivo 2d6, critico 6. Con l'Inno: 4 e 8. Tolto: di nuovo spenti | alta |
| L27 | 1440 IT, 1440 EN, 375 IT | Q29 → Menu → Stampa / Salva come PDF | Tre pagine, nessuna vuota. Katana +12, 1d6+3. CD di classe 21. Competenze: armi semplici, da guerra e senz'armi esperto; armature leggere e medie addestrato | alta |
| L28 | Tutte | Q29 col racket Furfante → Abilità → Inganno → Mentire | Titolo, prova +7 e testo nella lingua scelta; la finestra scorre fino in fondo | media |
| L29 | 1440 IT, 1440 EN | CSS1, solo tastiera: apri la finestra di classe, Tab fra le linguette, Invio su Attacco Furtivo, Spazio su una debilitazione, Esc | Il fuoco si vede sempre e non esce dalla finestra. Spazio spunta. Esc chiude solo la finestra; il fuoco torna sul nome della classe | media |
| L30 | 375 IT, 375 EN | `Q06-ladro-presa-L16` → le quattro linguette della finestra (Panoramica, Racket, Attacco Furtivo, Talenti) e tutte le sezioni della scheda | Titolo, linguette e nomi dei talenti interi, anche a capo. Fra le condizioni dell'Attacco Furtivo «Attacchi senz'armi agili o accurati» («Agile or finesse unarmed attacks») | bassa |

## Blocco 2. Bardo

Q12 = `Q12-bardo-composizioni-L20` (Enigmatica, Car 22, PF 248). LV4 = `QLV-04-bardo-L4` (Enigmatica, Car 18, PF 44). G5 = `G-bardo-composizioni-L5` (Car 12, PF 48). MA = `QFA-14-bardo-spenti-L10` (Virtuosismo, Car 20).

«Libro» = Incantesimi (Magia) → «Preparazione giornaliera».

| # | Dove | Fixture e passi | Atteso | Gravità |
|---|---|---|---|---|
| B1 | Tutte | Q12 → Libro. Guarda Benedizione. Aggiungi → «lentezza» → Lentezza. In Preparazione giornaliera scegli Benedizione, torna al libro | Benedizione non ha «Rimuovi dal libro», Lentezza sì. Solo Benedizione mostra «Incantesimo distintivo» | alta |
| B2 | 1440 IT, 375 EN | Continua: prepara Lentezza al posto di Benedizione, chiudi, cerca Lentezza nel repertorio. Poi «Cancella selezione» | Lentezza si lancia solo al grado 3. Benedizione non è più distintiva. Dopo la cancellazione Lentezza esce dal repertorio ma resta nel libro | alta |
| B3 | 1440 IT, 375 IT | Q12 → Libro → Aggiungi Forma di Melma, preparala, chiudi. Poi toglila dal libro | Compare Forma (a 375 in Altro). Tolta dal libro, sparisce | alta |
| B4 | Tutte | G5: +Bonus → Effetti → Inno di Coraggio. Leggi il Pugno. Poi accendi Inno di Raduno | Pugno +7, 1d4 → +8, 1d4+1. Con Raduno: Coraggio si spegne da solo, Pugno di nuovo +7, CA 17 → 18, Tempra +7 → +8, Riflessi e Volontà +9 → +10, resistenza 1 ai danni fisici | alta |
| B5 | 1440 IT, 375 EN | LV4: apri il Pugno, spunta Inno di Coraggio, tira. Chiudi, accendi l'effetto e riapri il Pugno | Con la spunta: +8 → +9, danno 1d4+1. Con l'effetto acceso: sempre +9, mai +10, e la spunta non aggiunge altro | alta |
| B6 | 1440 IT, 375 IT | MA: accendi Inno di Coraggio, porta i round al massimo dalla carta, poi Fine turno e Inizio turno | La carta parte da 1 round e arriva a 4, non a 5, con «Composizione Prolungata: 3 round, 4 con un successo critico». Dopo il turno: 3. Pugno +17, 1d4+1 | alta |
| B7 | 1440 EN, 375 IT | LV4: accendi Inno di Coraggio, Fine turno, Inizio turno | La carta non permette di superare 1 round. A inizio turno sparisce e il Pugno torna +8 | alta |
| B8 | Tutte | LV4, grado 1: spunta Colpo Sicuro come distintivo, riapri, togli la spunta | 0/2 → 1/2 → 0/2. Lucchetto, stella e nessuna ✕ su Colpo Sicuro. A 1440 la casella è allineata alla stella in testata; a 375 si tocca bene | alta |
| B9 | Tutte | LV4: sali a 5°, 6°, 7°, poi torna al 4° | 5°: PF 53, CD 21, slot 3/3/2. 6°: PF 62, CD 22, slot 3/3/3, compare «Preparazione giornaliera». 7°: PF 71, CD 25, attacco +15. 4°: PF 44, CD 20, attacco +10, slot 3/3, il pulsante sparisce | alta |
| B10 | 1440 IT, 375 EN | LV4 → piano, cambia la musa in sequenza: Virtuosismo, Eclettismo, Combattente, Zoofonia, Truffatore, Enigmatica | Talento e incantesimo di ognuna, senza resti della precedente: Composizione Prolungata e Lenire (punti focus 2); Esecuzione Versatile e Servitore Fantasma; Esibizione Marziale e Paura; Comunicazione Zoofona ed Evoca Animale; Esibizione Ingannevole e Parole Mordaci; Sapienza dei Bardi e Colpo Sicuro. Fuori da Virtuosismo: punti focus 1 | alta |
| B11 | 1440 IT, 375 IT | Q12: cambia la musa da Enigmatica a Eclettismo con un distintivo scelto, poi torna a Enigmatica | Sapienza dei Bardi lascia il posto a Esecuzione Versatile. Gli incantesimi scelti e il distintivo restano. Al ritorno tutto come prima | alta |
| B12 | 1440 IT, 375 IT | Q12 → tre incantesimi dal nome lungo con «Aggiungi incantesimo»: Maledizione del Sognatore ad Occhi Aperti (4), Destino Finale dello Sciame di Locuste (7), Squarciare le Nebbie verso il Paradiso (8) → elenco → Stampa | A 375 nomi interi in elenco, anche a capo, pulsanti separati. A 1440 il nome sta su una riga sola, per scelta (`CSS-MAPPA.md`): se non ci sta è tagliato **coi puntini** e il nome intero è nel suggerimento. In stampa la pagina degli incantesimi li mostra interi. CD 44, attacco +34 | alta |
| B13 | 1440 IT, 1440 EN | LV4 → Stampa | Quattro pagine: le tre fisse più gli incantesimi. CD 20, attacco +10. Inno di Coraggio, Contro Esibizione e Colpo Sicuro presenti | alta |
| B14 | 1440 IT, 375 IT | `SS1-bardo-incantesimi-sacri-L8` → gradi 1-4 | Pietra Magica e Infondere Vitalità una volta sola per grado, con lucchetto, stella e casella spuntata e spenta. Toccarla non cambia il contatore. CD 26, attacco +16 | alta |
| B15 | Tutte | `QFA-27-bardo-deep-lore-spento-L18` → accendi Archetipo Gratuito → piano, 18°: Profonda Sapienza, grado 1 → Lenire → Incantesimi, grado 1 | Lenire presente, senza rimozione. Nome accessibile «Concesso da Profonda Sapienza» / «Granted by Deep Lore». CD 39, attacco +29 | alta |
| B16 | 1440 IT, 375 IT | Continua: spegni Archetipo Gratuito, poi riaccendilo | Spento: Lenire sparisce. Riacceso: torna senza rifare la scelta | alta |
| B17 | 1440 IT, 375 EN | MA → Incantesimi → focalizzazione: lancia Composizione Prolungata, Rifocalizzare, lancia ancora, Riposo lungo | Punti focus 2/2 → 1/2 → 2/2 → 1/2 → 2/2. Inno di Coraggio è un trucchetto e non ne consuma | alta |
| B18 | 1440 IT, 375 EN | G5: scendi al 3°, guarda focalizzazione ed effetti, poi risali al 5° | 3°: PF 32, Inno di Raduno assente. Dal 4° (PF 40) torna, senza rifare la scelta del talento | alta |
| B19 | 1440 IT, 375 IT | G5 con `addFeat(c,'Harmonize',6)`, portato al 6°: accendi Inno di Coraggio e poi Inno di Raduno | Con Armonizzare restano accesi tutti e due: Pugno +9, 1d4+1; CA 19 | media |
| B20 | 1440 IT, 375 EN | Q12 con `addFeat(c,'Discordant Voice',20)` → Pugno → spunte | Pugno +29, 1d4+2. Con l'Inno +30, 1d4+3. Voce Discordante aggiunge 1d6 sonoro | media |
| B21 | 1440 IT, 375 IT | MA portato all'11° → Armi (a 375 Colpi) → carta del Pugno | Nella carta c'è la spunta «Specializzazione critica con una composizione attiva (Esperienza con le armi del Bardo)»; accesa, sotto si legge l'effetto critico. Al 10° non c'è. Mai nel pannello situazionale | media |
| B22 | 1440 EN, 375 IT | Q12 → «Aggiungi incantesimo», filtri C, 1 e 5. Poi cerca Bacchanalia; cercalo anche in Rituali → «+ Sfoglia riti» (EN «+ Browse Rituals»; a 375 «+ Aggiungi rito») | «300 / 756»: il rito occulto non è contato. C: 40. 1: 104. 5: 88. Baccanale: nessuna riga fra gli incantesimi, una fra i riti | media |
| B23 | 1440 IT, 375 IT | LV4 e Q12: apri tutti i gruppi e conta le caselle vuote. In LV4 cerca Forma Aberrante al grado 5 | LV4: Trucchetti 5, grado 1: 3, grado 2: 3, Forma Aberrante assente. Q12: Trucchetti 5; grado 1: 1; 2: 3; 3: 2; 4-9: 3; 10: 2 | media |
| B24 | 1440 IT, 375 EN | `QLV-09-bardo-L15` → 16° → 15° | 15°: PF 188, CD 36, attacco +26, slot dell'8° grado 2. 16°: PF 200, CD 37, slot 3. Il lancio in più è la risorsa giornaliera «Vantaggio dell'Erudito», 1/1: a 1440 nella scheda Risorse, a 375 in Altro → Equipaggiamento. Al 15° la risorsa non c'è e tornano i valori di prima | alta |
| B25 | Tutte | LV4 → clic sul nome della classe (a 375 Altro → «Privilegi e scelte di classe») | «Meccaniche di classe», «Nessuna meccanica speciale per questa classe.»; in EN «No special mechanics for this class.». A 375 il pulsante c'è e apre lo stesso messaggio. Esc chiude e il fuoco torna sul nome della classe, o sul pulsante a 375 | bassa |
| B26 | 1440 IT, 1440 EN | Q12, solo tastiera: apri il Libro, Tab, cambia linguetta, Aggiungi, scrivi «paura», scegli, Esc due volte | Il primo Esc chiude solo la ricerca, il secondo il libro. Fuoco sempre visibile, poi di nuovo sul pulsante di partenza | media |
| B27 | 1440 IT, 375 IT | Q12 → 3°: aumento Diplomazia; 6°: Dedizione dell'Ammaliatore | «Scegli il primo trucchetto (occulto, illusione o mentale)» e il secondo. Fra le voci Frastornare e Figmento, mai in inglese | media |
| B28 | 1440 IT, 375 IT | `QFA-10-goblin-bardo-effetti-L5` → Menu → «Configura regole varianti» → accendi Archetipo Gratuito → note dei tiri salvezza (a 1440 suggerimento dei distintivi, a 375 in Stato) | Prima di accenderlo nessuna nota di Ben Ferrato (quella di Audacia sulla Volontà c'è sempre): il talento sta in quello spazio ed è inattivo. Dopo, su Tempra, Riflessi e Volontà, Ben Ferrato: +1 di circostanza, con i tratti uditivo, illusione, linguistico, sonoro o visivo, leggibili | bassa |

## Blocco 3. Piano, incantesimi, innati, altre classi

Q19b = `Q19b-investigatore-L9`. DC2 = `DC2-guerriero-mago-L5`.

| # | Dove | Fixture e passi | Atteso | Gravità |
|---|---|---|---|---|
| P1 | 1440 IT, 375 IT | Q19b → 4°: Lancio Esoterico di Incantesimi al posto di Prontezza del Detective. Occulto; Paura al 4°, Invisibilità al 6°, Eroismo all'8° → Incantesimi innati | Tre righe: Grado 1, Grado 2, Grado 3, tutte «Occulto» e 1/1, leggibili | alta |
| P2 | 1440 IT, 375 EN | Q19b al 12°, stessa sostituzione. Grado 1 vuoto, al 12° Lancio di Incantesimi Esoterico Superiore. Poi al 4° scegli Guarire | Prima: «Fai prima la scelta nel talento o nella capacità.» Dopo: l'avviso sparisce; Collera Divina (4) e Respiro di Vita (5) si scelgono e negli innati sono «Divino», 1/1 | alta |
| P3 | 1440 IT, 375 IT | Q19b, stessa sostituzione: non toccare la tradizione, scegli Paura, riapri, scegli Guarire | Una sola riga: Guarire, Grado 1, Divino, 1/1 | alta |
| P4 | Tutte | Q19b → Incantesimi, Arciere Arcano → impara Raffica di Forza. Grado 1: Azioni spese 2, tira; poi 3 | 2d4+2 da forza; poi 3d4+3. Comandi di azioni, grado e rimozione distinti | alta |
| P5 | 1440 IT, 375 IT | `Q10-mago-maestria-evocazioni-L20` → archetipo Chierico → impara Approssimare → lancio dadi | Icona delle azioni separata dalla rimozione. Titolo «Approssimare». Chiudendo, il trucchetto resta | media |
| P6 | Tutte | Q19b → talento generale del 3°: cambialo, ricarica. Poi «Rimuovi» su Poliedrico | La riga cambia, niente doppioni, resta dopo la ricarica. Con Poliedrico spariscono solo i talenti che porta con sé | alta |
| P7 | 1440 IT, 375 IT | Q19b → cambia eredità, rimetti la precedente. Poi dalla riga del talento dell'eredità scegline un altro, e riscegli lo stesso | Con l'altra eredità il talento sparisce. La riga cambia senza lasciare il vecchio. Riscegliere lo stesso non cambia nulla | alta |
| P8 | 1440 IT, 375 IT | Q19b → slot personalizzati: aggiungi un talento di abilità al 2°, riempilo, togli lo slot | Compare nel posto aggiunto e sparisce con lo slot | media |
| P9 | 1440 EN, 375 IT | DC2 → riempi e svuota il talento di classe del 2° del Mago | Compare e sparisce solo da quel posto | alta |
| P10 | 1440 IT, 375 EN | Nuovo personaggio senza scegliere nulla → elenco. Poi un altro, scegliendo la classe → elenco | Il primo non compare, il secondo sì | media |
| P11 | 1440 IT, 375 IT | DC2 → 5°, Aumenti | Intelligenza «16 → 18», Forza «18 → 19». Come aumento di classe del 1° solo Forza o Destrezza | alta |
| P12 | 1440 IT, 375 IT | Q19b → Aumenti di attributo, background: Destrezza nella seconda casella, poi nella prima | Nessun pulsante scelto nella seconda, contatore 1/2 | media |
| P13 | 1440 IT, 375 IT | Q19b → Addestramento: togli Furtività, rimettila, Applica, riapri | Furtività si può riscegliere. In scheda è Maestro. Le scelte di classe e background sono spente | alta |
| P14 | 1440 IT, 375 EN | Q19b → aumento del 7°: togli Intelligenza, scegline un altro. Poi l'aumento di abilità del 7° | L'abilità presa con quel +1 (Artigianato) va via. «Grado massimo al livello 7: Maestro» | alta |
| P15 | 1440 IT, 375 IT | `E-cineta-weapon-infusion-L5` → 4°, aumento | Destrezza, Costituzione e Forza spente, con il testo degli aumenti graduali che nomina Destrezza | media |
| P16 | 1440 IT, 375 IT | `Q21d-psichico-L14` → cambia la mente subconscia | L'aumento di classe segue la caratteristica della mente | media |
| P17 | 1440 IT, 375 IT | `I4e-sangue-di-drago-forma-L18` → scelte dell'eredità: cambiane una, conferma, riapri. Q19b → lingue | La scelta nuova è selezionata. Una lingua presa in una casella manca nelle altre | media |
| P18 | 1440 IT, 375 IT | `QLV-16-spadaccino-L5` → 2°: Caduta Felina → apri il 4° ed evidenziala → torna al 2° | Nel 4° non c'è «Rimuovi». Dal 2° «Rimuovi» svuota solo il 2° | alta |
| P19 | 1440 IT, 375 IT | `Q30-mago-archetipi-incantesimi-L10` → 2°, Dedizione del Truffatore Magico → seconda casella → riapri, Svuota | La prima casella resta libera e la Dedizione resta | media |
| P20 | Tutte | `QLV-07-guardiano-L19` → 8°: Provocazione di Gruppo → finestra, Provocazione: Orco/a, Lupo/b, Troll/c. ID: scrivi b, poi d. Rimuovi Lupo, conferma d | A 3/3 l'avviso nomina Orco. Con b sparisce, con d torna. Alla fine Orco, Troll e d. Avviso intero in IT ed EN | media |
| P21 | 1440 IT, 375 IT | `QLV-01-guardiano-L4` → 1°: Guardia del Corpo → Provocazione: Orco con ID 1, proteggi Kyra; poi Goblin con ID 1; Inizio turno | −1 e −2 contro Kyra accanto al nemico. Resta solo Goblin. Dopo il turno l'elenco è vuoto e Kyra ancora scelta | media |
| P22 | 1440 IT, 375 EN | `QLV-02-alchimista-L4` → Creazione → Formulario → Aggiungi formula: «Avanti»; cerca Fiore Ammaliante (Lilla), prendilo, ricerca; cerca `zzz-no-match` | Pagina 2. Il formulario ha una copia e la ricerca non ne offre altre. «Nessuna formula trovata.» | media |
| P23 | 1440 IT, 375 IT | Stessa fixture: cerca Manette Buone | Due pulsanti di 9° livello: 350 mo non comune, 250 mo comune | bassa |
| P24 | Tutte | `Q16-druido-forme-ordini-L12` → 10°: Arma Verdeggiante; 12°: Arma Incontaminata → dettaglio e finestra del Druido | «1d6 danni persistenti da sanguinamento» in tutti e due i posti (EN «1d6 persistent bleed damage») | media |
| P25 | 1440 IT, 375 IT | `N259-guerriero-materiale-senza-grado-L8` → 3°: Sapienza Aggiuntiva (Guerra dai suggerimenti); 4°: Dedizione del Comandante → la sua seconda Sapienza; ricarica | La casella non propone «es. Guerra». La seconda Sapienza resta dopo la ricarica, addestrata | media |
| P26 | 1440 IT, 375 IT | `H-guerriero-signature-synergy-L16` → 14°, evoluzione | Solo Forma Scavatrice e Stazza Massiccia | bassa |
| P27 | 1440 IT, 375 IT | Q19b → Studi Flessibili con Inganno → aumento del 3° su Inganno | Nella finestra «Non addestrato → Addestrato». In scheda Addestrato, non Esperto | media |
| P28 | 1440 IT, 375 IT | Q19b → Furtività Rapida (8°). `shadow-L18` → Azioni → Battuta Pungente | «…mentre scavi, scali, voli o nuoti». «alla tua Battuta Pungente» e «se usi di nuovo Battuta Pungente con successo» | cosmetica |

## Blocco 4. Scheda al tavolo, zaino, nomi lunghi, stampa

AL = `O3S3-alchimista-bomba-progetti-L5`. ZA = `AR1-guerriero-cavalcatura-apocalisse-L16` (15 mo, zaino vuoto). Q7 = `Q07-campione-zelo-L16`. AM = `O3S1-guerriero-armi-L8`.

| # | Dove | Fixture e passi | Atteso | Gravità |
|---|---|---|---|---|
| S1 | Tutte | Q7 al 7° con lo Scudo d'Acciaio → Benedizioni → Scudo Benedetto → Difesa. Togli 5 PF allo scudo, sali al 10°, torna al 7° | 72/72 → 67/72 → 79/84 → 67/72 | alta |
| S2 | 1440 IT, 375 IT | Q7 al 7° con Scudo Benedetto: attiva il bracciale. Poi riponilo, prendi un secondo Scudo d'Acciaio a 15/20 e impugnalo; ricarica | Bracciale 24/24 senza la nota in Benedizioni. Scudo benedetto 67/72, anche dopo la ricarica | alta |
| S3 | Tutte | AL → Aggiungi condizione: Spaventato 1, poi 3. Riapri e scegli 1 | CA 21 → 20 → 18. «Già nel personaggio» sul pulsante | alta |
| S4 | 1440 IT, 375 EN | AL → bonus personalizzato: Riparo, +2, circostanza, CA, 3 round → Salva come modello → Applica → Fine turno, Inizio turno | CA 23, durata 3 → 2. Il modello resta disponibile | alta |
| S5 | 1440 IT, 375 IT | AL → Difesa → Resistenze e immunità → Fuoco 0, poi 1 | Con 0 la resistenza è spenta e l'immunità disponibile. Con 1 appare Fuoco 1 | media |
| S6 | Tutte | AL → Creazione → formula Torcia → Progetti → Nuovo progetto: Torcia, 4 mo. Avvia, annulla. Ripeti, paga 2 mo, raccogli | Materiali iniziali 2 mo. Annullato: 15 mo. Alla fine 11 mo e una Torcia | alta |
| S7 | Tutte | ZA → Aggiungi equip. → Frecce → Compra. Premi −, chiudi, riapri | 10 pezzi, Volume L, 14 mo 9 ma. Poi 9 pezzi, Volume totale 0 | alta |
| S8 | 1440 IT, 375 EN | ZA → Sacco, quantità 5 → Compra | Cinque contenitori 0/8, totale 5 L, 14 mo 9 ma 9 mr | alta |
| S9 | 1440 IT, 375 IT | ZA → gratis due Zaini e una Scala a Pioli (3 m). Primo indossato, secondo nel primo, scala nel secondo. Poi + sulla scala, ricarica | `3; 1 L/4`, `3/4`, totale `1; 1 L`. Dopo il +: `6; 1 L/4` e `6/4` in rosso, anche dopo la ricarica | alta |
| S10 | 1440 IT, 375 IT | ZA → due Zaini indossati, una scala in ciascuno | 3/4 ognuno, Volume totale 4 | media |
| S11 | 1440 IT, 375 IT | ZA → Baule, Cotta di Maglia, Brocchiere Sfarzoso; riponi gli ultimi due nel Baule, poi «Ripristina». Da Difesa: Riponi la Cotta, Rimuovi il Brocchiere | Dopo Ripristina: Baule 0/8, i due sotto Indossato, attivazione del Brocchiere presente. Alla fine tutti e due in Pronto (3 e L), senza attivazione | alta |
| S12 | Tutte | ZA → oggetto personalizzato Medaglione, 2 mo, quantità 8, «Paga subito il prezzo». Poi 3. Poi Vendita, Tutti, Prezzo pieno | 16 mo: «Fondi insufficienti: 15 mo < 16 mo». Con 3: 6 mo, restano 9 mo. Venduti: 15 mo, nessun Medaglione | alta |
| S13 | 1440 IT, 375 IT | ZA → gratis Dardi per Balista da Zaino, Sacco di Gatti, Kit dell'Avventuriero | Tasti quantità sui primi due, nessuna voce per riporvi dentro altro. Il kit indica 1 | bassa |
| S14 | Tutte | AM → Opzioni della Spada d'Arme → tendine delle rune: +1 e Poderosa → salva → riga, carta del Colpo, stampa | Tendine intere, anche «Runa Poderosa (Superiore)». Nome «Spada d'Arme Poderosa +1» (EN «+1 Striking Longsword»). Due dadi: 2d8. L'app non mostra il danno diviso per fonte, quindi «Runa Poderosa» si legge solo nella tendina | alta |
| S29 | Tutte | `O3S3-guerriero-rune-armatura-scudo-L8` → zaino, poi carta del Colpo della Spada Corta | «Spada Corta Poderosa Infuocata Gelida Superiore +2», «Corsaletto Resiliente +2», «Scudo d'Acciaio (Animata)»; la spada salvata come «+1 Fiammante Spada Lunga» si legge «Spada d'Arme Infuocata +1». EN: «+2 Striking Flaming Greater Frost Shortsword», «+2 Resilient Breastplate», «Animated Steel Shield», «+1 Flaming Longsword». Stesso nome sulla carta del Colpo: +18/+14/+10, 2d6+2. A 375 il nome lungo va a capo e non copre i pulsanti | alta |
| S30 | 1440 IT, 375 IT | Stessa fixture → Opzioni del Corsaletto: Scivolosa ed Estinzione → «Salva senza pagare» → zaino, Difesa, stampa | «Corsaletto Resiliente Scivoloso Estinzione +2» dappertutto: «Scivoloso» si accorda, «Estinzione» no | media |
| S15 | 1440 IT, 375 IT | `O3S3-guerriero-rune-armatura-scudo-L8` → tendine di armatura e scudo, tutte aperte | «Runa di Potenziamento dell'Armatura +4», «Runa Resiliente (Superiore)» e «Runa Rinforzante…» leggibili fino in fondo | media |
| S16 | 1440 IT, 375 IT | ZA → aggiungi gratis: Bacchetta delle Palle di Fuoco Fumanti (Incantesimo di Grado 9), Maschera del Custode dei Segreti (Mietitore della Reputazione), Parabracci della Deviazione dei Proiettili (Superiori), Pietra degli Eoni (Ottagono di Quarzo Trasparente) → elenco, dettaglio, spostamento, vendita, stampa | Nomi interi, anche a capo. Quantità, prezzo e pulsanti non coperti | media |
| S17 | 1440 IT, 375 IT | ZA → aggiungi e impugna Coltello da Lancio (Maledizione dell'Estinzione); indossa Armatura Completa dei Cavalieri Infernali → Colpi, Difesa, stampa | Come sopra. Attacco e danno restano accanto al nome giusto | media |
| S18 | Tutte | `QFA-01-guerriero-archetipi-spenti-L10`, rinominato «Cavaliere della Grande Torre di Mezzanotte». Pacchetto → talento di classe «Buio», 1°, tratto fighter, senso scent preciso, condizione «solo di notte» → sceglilo al 1° | A 1440 «Situazionale: Fiuto (preciso) (solo di notte)» si legge senza passare il mouse; nome, classe e livello non si sovrappongono. A 375, in Profilo · Note, il senso è uno solo e situazionale | media |
| S19 | 1440 IT, 375 IT | Q19b (`Q19b-investigatore-L9`) → Mutageno di Argento Vivo (Moderato) da +Bonus → Pugno | Pugno +16 → +18, Arco Corto fermo a +18. A parità la spunta con Intelligenza è offerta e il totale resta +18 | alta |
| S20 | 1440 IT, 375 IT | Q19b, come S19, con Stratagemma Certo e Bomba di Colla (Inferiore) con extra 1d4 da fuoco. Spunta Int, tira; con naturale da 2 a 19 scrivi una CA di 1 sopra il totale; poi spunta Stratagemma Certo | Solo allora «Danno» si accende: metà di 3d6 da fuoco. Critico e triplo restano spenti. Con Destrezza restano spenti tutti e tre | media |
| S21 | 1440 IT, 375 IT | `Q29-ladro-rissoso-L5` → Bomba di Colla (Inferiore) con extra 1d4 da fuoco → effetto Sovraccarico dell'Arma, grado 1, su quella bomba → riga e stampa | «1d4 fuoco +1d6 spirituale». Il critico raddoppia la somma. Tolto l'extra, il danno diretto sparisce | media |
| S22 | 1440 IT, 1440 EN, 375 IT | `stampa-incantesimi-L9` → Stampa | Quattro pagine; l'ultima su due colonne, con grado 5, focus e rituali leggibili. CD 24, attacco +14 | alta |
| S23 | 375 IT, 375 EN | `stampa-biografia-azioni-L5` → Stampa: titoli delle azioni | Le lettere non sono tagliate in basso. Difetto noto di 2 px (`.ps-act-head`): qui si decide se si vede | cosmetica |
| S24 | 1440 IT, 375 IT | `H-guerriero-signature-synergy-L16` → aggiungi e indossa Corsaletto a Lamelle → profilo → stampa → togli | «6 m · Ingombrante -1,5 m» in testata a 1440 e nel Profilo a 375. In stampa solo la distanza, uguale: «Velocità: 6 m». Tolta l'armatura, 9 m e la voce sparisce | media |
| S25 | 1440 IT, 375 IT | `G-chierico-L5` → condizioni Risucchiato 1, Sbigottito 1, Indebolito 1 → Abilità | Nomi interi su carte e testata. «Intimidazione» e le Sapienze intere | bassa |
| S26 | 1440 IT, 375 IT | AM → Equipaggiamento → Aggiungi equip. con 0 mo (tutto speso) → un oggetto a pagamento | «Compra» è spento e si vede che lo è | bassa |
| S27 | 1440 IT, 375 IT | `H-guerriero-devout-magic-L16` → testata; poi Vendita: seleziona un oggetto, provoca un avviso, chiudilo | CA 30, Percezione +22. La selezione in Vendita resta | media |
| S28 | 1440 IT, 375 IT | ZA → 11°, Talento generale → cerca Robustezza | Una sola riga «Robustezza». Se ce ne sono due è il punto R8 di `seguiti-in-attesa.md` | bassa |

## Blocco 5. Telefono, finestre, tastiera, ricerca coi nomi di prima

SB = `Q22-stregone-bastone-del-fuoco-L5`. RL = `DCP10-ranger-precisione-lupo-L5`. ST = `D-strega-famiglio-L5`. TV = `utente-taren-voss-kineticist-L5`. BP = `BP3-ladro-ingannare-oggetti-L5`.

| # | Dove | Fixture e passi | Atteso | Gravità |
|---|---|---|---|---|
| T1 | 375 IT, 375 EN | SB senza preferenze → Menu → Interfaccia telefono → Classica → ricarica → Nuova → ricarica. Poi `?tel=attuale` e `?tel=nuova` | Prima apertura su Colpi con cinque pulsanti. Ogni scelta resta dopo la ricarica; il parametro sparisce dall'indirizzo | alta |
| T2 | 768 e 1440 IT | SB → Menu, poi `?tel=nuova` | Scheda del computer, senza «Interfaccia telefono». Il parametro non cambia la preferenza | media |
| T3 | 375 IT | SB → PF → −5 → chiudi. Magia → grado 1 → Lancia Raffica di Forza → «Ripristina tutti gli slot incantesimo» | 48/48 → 43/48, anche in Magia. Slot 4/4 → 3/4 → 4/4, «Slot ripristinati», PF sempre 43/48 | alta |
| T4 | 375 IT, 375 EN | SB → tocca Tempra, Riflessi, Volontà, Percezione | +11, +10, +11, +9. Ogni tocco apre il suo tiro | alta |
| T5 | 375 IT | SB → Stato → Magia del Sangue: scegli CA, tira Tempra; scegli i tiri salvezza, tira Riflessi; torna a CA | CA 21 con Tempra +11. Poi CA 20 con Riflessi +11. Poi CA 21 con Riflessi +10 e la spunta dei TS spenta | alta |
| T6 | 375 IT | RL → finestra di classe → Compagno → «+ Condizione» → chiudi con × → un «Indietro» del browser. Ripeti aggiungendo Spaventato 1 | Un solo Indietro chiude la finestra del Ranger e la scheda resta. Alla riapertura c'è «Spaventato 1» | alta |
| T7 | 1440 IT, 1440 EN | RL → finestra di classe → Compagno → «+ Condizione» → clic su Spaventato → Esc → Esc. Anche col cursore nella ricerca. In EN «+ Effect» | Il primo Esc chiude solo la finestra interna, il secondo quella del Ranger. Nessuna condizione aggiunta | alta |
| T8 | 1440 IT | RL → come T7, solo tastiera: scrivi «Spaventato», Tab, Invio, Tab fino ad «Aggiungi condizione», Invio | «Spaventato 1» sul lupo. La riga a fuoco ha il contorno | media |
| T9 | 1440 EN | RL → «+ Condition», ricerca vuota: Tab, frecce, Fine, Inizio, Tab | Il fuoco va di riga in riga e la lista scorre. Il dettaglio cambia solo con Invio. Un altro Tab esce dalla lista | media |
| T10 | 375 IT | RL → Altro → Compagni → «+ Condizione» → scorri col dito in orizzontale sul dettaglio. Ripeti con «+ Effetto» | La finestra resta aperta e la sezione non cambia | media |
| T11 | 375 IT | ST → Compagni → «+ Aggiungi famiglio o compagno»; «Modifica» sul famiglio; Equipaggiamento → Risorse → «+ Aggiungi». `O3S3-alchimista-bomba-progetti-L5` → Aggiungi formula; Nuovo progetto. Per ognuna tocca fuori in alto | La finestra oscura tutto lo schermo ed è centrata. Il tocco fuori la chiude senza cambiare sezione | media |
| T12 | 1440 IT, 375 IT | Compagno con un attributo modificabile (pacchetto → Compagni → Nuovo «Lupo»): nel campo Car scrivi `-` e poi `2` **dalla tastiera**; salva, riapri | Il campo mostra −2 mentre si scrive e dopo la riapertura. Mai 2, mai 0 | alta |
| T13 | 375 IT, 375 EN | TV → Colpi → Impulsi: prima e seconda Esplosione, a distanza e con «Corpo a corpo» | 1 azione +12, 2d6; 2 azioni +12, 2d6+4. Corpo a corpo: 2d6+2 e 2d6+6 | alta |
| T14 | 375 IT, 1440 IT | TV → prima Perforante, Corpo a corpo, Agile; seconda Tagliente, Da lancio. Passa ad Armi, Azioni, Colpi, ricarica. Poi `E-cineta-weapon-infusion-L5` e di nuovo TV | Le due combinazioni restano, anche a 1440. L'altro PG parte da Elettricità, distanza, Nessuna | alta |
| T27 | 1440 IT, 375 IT | `O3S3-guerriero-rune-armatura-scudo-L8` → aggiungi un'arma → cerca «stocco»; poi «Bastone Bo» | «Spada da Lato (prima «Stocco»)», e la nota anche sulle altre voci trovate dal nome vecchio (per esempio «Spada da Lato della Vipera»). A 375 la nota va a capo dentro la riga. «Bastone Bō» si trova senza nota: è lo stesso nome | alta |
| T28 | 1440 EN, 375 EN | Continua in inglese: cerca di nuovo «stocco», poi «Rapier» | Nessuna nota, né in italiano né in inglese. «Rapier» si trova come sempre | media |
| T29 | 1440 IT, 375 IT | `/browse`, talenti → «Abbandono Sconsiderato» | «Sfrenato Abbandono (prima «Abbandono Sconsiderato»)» | media |
| T30 | 1440 IT, 375 IT | `O3S3-chierico-forma-angelica-L13` → Rituali → «+ Sfoglia riti» (a 375 «+ Aggiungi rito») → «animare oggetto» | «Animare Oggetti (prima «Animare Oggetto»)» | media |
| T15 | 375 IT | TV, copia di prova → 1°: Portale cinetico → Doppio portale, Aria e Terra → Impulsi → Terra: Tagliente, Corpo a corpo, Agile → ricarica | 2d8+2 e 2d8+4. Resta Terra. Tornando ad Aria si ritrovano le sue opzioni | media |
| T16 | 375 IT, 375 EN | BP → Colpi: scorri in giù, tocca PF, chiudi, risali. Poi Maiusc+Tab dalla sezione fino al Menu | Testata da 159 a 59 px e ritorno. Tempra +9, Riflessi +13, Volontà +11, Percezione +11, CA 21. Col fuoco nella testata questa resta aperta | media |
| T17 | 375 IT, 375 EN | BP → Altro → Equipaggiamento → apri la riga degli strumenti | «Valuta · Riordina» / «Currency · Reorder». Dentro 15 mo e investiti 0 / 10. Bacchetta e Pergamena interi prima di scorrere | bassa |
| T18 | 375 IT | SB → Azioni → Filtri → Base → chiudi → riapri → Tutti | «Filtri (1)» da chiuso, poi «Filtri». La lista è subito visibile | bassa |
| T19 | 375 IT | SB → Altro → «scelte da fare» → tocca l'avviso nel piano → + e − di Livello | Il primo tocco apre Creazione e livelli, il secondo porta alla prima scelta. Livello 5 → 6 → 5, nome invariato | media |
| T20 | 375 IT | SB → PF → + di «PF massimi prima delle condizioni» → «Usa i PF massimi calcolati» | 48/48 → 49/49 → 48/48 | media |
| T21 | 375 IT | SB → Azioni, `Q10m-automa-energy-beam-L5` → Stato, riapri tutti e due. SB → Classica → Difesa → Nuova | Ognuno riapre la sua sezione. La Nuova riapre Azioni | media |
| T22 | 1440 IT, 375 IT | `O3S4-guerriero-torcia-randello-L5`: chiudi «Indossato»; a 1440 trascina la Torcia sul titolo chiuso, a 375 usa Posizione → Indossato; riapri | Indossato 0 → 1, resta chiuso. Pronto 1 → 0. Riaperto: una sola Torcia | alta |
| T23 | 1440 IT, 375 IT | TV → apri Riposto e lo Zaino, chiudi Pronto → «Chiudi tutto» → «Apri tutto» → ricarica | Spariscono le righe, restano i titoli coi conteggi. Lo Zaino è ancora aperto. Vendita non cambia | media |
| T24 | 1440 IT, 375 IT | `H-guerriero-oggetti-con-modalita-L16` → chiudi e riapri «Attivazioni degli oggetti» | Chiusa: conteggio 2. Aperta: Visiera Pharasmina e Scialle delle Stagioni, tiro 12d6 della visiera | bassa |
| T25 | 1440 e 375, IT ed EN | `css1/CSS1-comandante-cry-havoc-L19` e `Q22g-dragonet-soffio-L5` → Azioni | «Tira il danno» 44 px in entrambe le carte, 4d6 contundente + 4d6 sonoro. Soffio del Draghetto: quattro tasti di almeno 44 px | bassa |
| T26 | 375 IT, 1440 IT | `Q49-guerriero-due-assurance-L4` → Abilità → Furtività | 375: Garanzia 16 (Nuova e Classica). 1440: modificatore ordinario | media |

## Blocco 6. GM senza login, contenuti personalizzati, due schede

Profilo **vuoto**, da solo sulla sua porta. AB = due schede dello stesso profilo. PC = `QFA-01-guerriero-archetipi-spenti-L10`. «Pacchetto» = Menu → Pacchetto personalizzato.

| # | Dove | Fixture e passi | Atteso | Gravità |
|---|---|---|---|---|
| M1 | 1440 IT, 375 IT | AB, `A-guerriero-unicorn-rider-L2`: nella prima Punti Eroe da 1 a 3. Poi elimina il PG dall'elenco | Nella seconda si legge 3. Dopo l'eliminazione: «Personaggio non trovato», senza ricrearlo | bloccante |
| M2 | 1440 IT, 375 IT | AB, da `/sheet` vuota: nella prima scegli Guerriero; aprilo nella seconda e scrivi «Bosco» nelle Note; nella prima Punti Eroe a 3 | Tutte e due mostrano «Bosco» e 3 punti. Un solo PG in elenco | bloccante |
| M3 | 1440 IT, 375 IT | AB su TV (`utente-taren-voss-kineticist-L5`), Impulsi, aperte prima del primo clic: Tagliente nella prima, Da lancio (2 azioni) nella seconda; ricarica | Restano tutte e due le scelte | alta |
| M4 | 1440 IT, 375 IT | AB, `/gm/monsters` → Editor: crea un mostro; nella prima CA 10 → 33, nella seconda nome «Orco». Poi eliminalo nella prima e scrivi «Bosco» nella seconda | «Orco» con CA 33. Poi avviso e «Salva come nuovo»; alla fine una sola voce «Bosco» | alta |
| M5 | Tutte | `/gm/monsters` → Crea mostro → Aggiungi attacco: in Mod., Bonus e Intelligenza entra nel campo e scrivi `5`, poi `-3`, **dalla tastiera**; prova le frecce | Lo 0 è selezionato all'ingresso. Restano 5 e −3. Sul telefono il meno si può scrivere | alta |
| M6 | 1440 IT, 375 IT | Stesso editor → Scrivi a mano «2d6+3 tagliente e 1d6 sanguinamento» → tira | «Tira danno» 2d6+3 tagliente e, a parte, persistente 1d6. Lo stesso con «2d6+3 tagliente più 1d6 fuoco (persistente)» | alta |
| M7 | 1440 IT, 375 EN | Scrivi a mano «2d8 + 13 slashing plus 2d6 persistent bleed» → Modalità guidata → cambia e rimetti il tipo. Poi «2d6+5 tagliente (3d6+5 in carica)» → Modalità guidata | Due tiri: 2d8+13 e 2d6 persistente. Nel secondo caso un avviso leggibile e il testo intatto | media |
| M8 | 1440 IT, 375 IT | Incontri: crea «A $&», duplica, rinomina dall'elenco. Nuovo incontro: nome e «Fossa» fra i pericoli, Salva | «A $&» e «A $& (copia)». Salva chiede conferma; annulla, livello 0, Aggiungi pericolo, Salva: nessun altro avviso | media |
| M9 | 1440 IT, 375 IT | Incontri → Modifica: scegli un Orco senza aggiungerlo, Salva, annulla nell'avviso | Si torna al modulo con l'Orco ancora scelto | media |
| M10 | 1440 e 375, IT ed EN | Promemoria del GM → «Cambiare Formazione» / «Change Formation» | Triangolino sulla riga del titolo, che va a capo accanto. Carta chiusa alta 64 px. Nessuna carta col triangolino da solo | cosmetica |
| M11 | 375 IT | Tracker del GM con molte righe, apri la barra PF di una riga in alto, scorri finché esce, Esc | Il campo si chiude e la pagina **non** torna in cima (nota mai dimostrata in `seguiti-in-attesa.md`) | bassa |
| M12 | Tutte | Senza PG, con un mostro salvato: in console scrivi `{` nella chiave `pf2e-gm-monsters`, ricarica `/gm/monsters`. Ripeti con `pf2e-gm-encounters` e `pf2e-gm-item-library` | Avviso con pulsanti leggibili in ogni scheda, elenco non sostituito da uno vuoto. Recuperando si torna all'elenco | alta |
| M13 | 1440 IT, 375 EN | PC → Pacchetto → salva una classe, una stirpe e un talento; sceglili nel piano. Esporta, «Rimuovi pacchetto», conferma. Poi reimporta | La conferma dice quante voci. Piano e Talenti: «Definizione mancante». Dopo l'importazione tutto torna, senza rifare le scelte | bloccante |
| M14 | 1440 IT, 375 IT | PC → arma a distanza «Arco»: in EN gittata 30, poi 100; leggi in IT. Impugnala, esporta, eliminala, reimporta | 100 piedi = 30 m. «Definizione mancante» coi pulsanti per riporre e togliere. Poi il Colpo torna | alta |
| M15 | 1440 IT, 375 IT | PC → armatura «Piastra» CA 4 e scudo da 30 PF, equipaggiati. Scudo a 10, poi a 30. Elimina «Piastra» | 10/10, poi 10/30. Avviso e pulsante per togliere l'armatura; CA giusta dopo | alta |
| M16 | 1440 IT, 375 IT | PC → Scudo d'Acciaio con materiale da 60 PF, una copia riposta a 55. Rimuovi e reimporta il pacchetto | 60/60 e 55. Togliendo 5 PF senza pacchetto: 55/60 al ritorno | alta |
| M17 | 1440 IT, 375 IT | PC → talento «Prova»: bonus all'attacco, scrivi 12 e «agile, finesse». Salva, riapri | 12 e tutte e due le voci | alta |
| M18 | 1440 IT, 375 IT | PC → talento «Eco», tratti «Fuoco, filo-di-Luna, agile-5»; bonus al danno col filtro «Accurata, agile-5». Salva, ricarica, Modifica | L'avviso elenca solo gli ultimi due tratti. Salva resta acceso. Dopo: «fire, filo-di-Luna, agile-5» e «finesse, agile-5» | media |
| M19 | 1440 IT, 375 IT | PC → arma «Eco» con tratto agile-5 dalle Opzioni, senza pagare | La carta mostra «agile-5»; le penalità restano −5 e −10 | media |
| M20 | Tutte | PC → Classi → Nuovo → privilegio con la sola descrizione. Compagni → solo il dado d8. Oggetto personalizzato → bonus svuotato | «Salva» spento col motivo leggibile accanto, finché non si corregge | media |
| M21 | 1440 IT, 375 IT | PC → Compagni: tratti «Accurata, filo-di-Luna», sensi «eco della Luna», Velocità Terreno 15 m e Nuoto 1,5 m (un campo «portata» non c'è). Classi: abilità «acrobazai» | Due avvisi, testi conservati, misure tornate uguali. «acrobazai» spegne Salva | media |
| M22 | 1440 IT, 375 IT | PC → eidolon: secondo tipo vuoto, salva, riapri. Poi modifica un attributo del secondo senza nome | Resta il primo. Nel secondo caso un avviso | media |
| M23 | 1440 IT, 375 EN | AB su PC: con una bozza aperta nella prima, modifica la stessa voce nella seconda. Poi salva due voci diverse | Testo della bozza conservato e avviso visibile. Alla fine ci sono tutte e due le voci | alta |
| M24 | 1440 IT, 375 IT | AB su PC: armatura personale +4 e talento con bonus ai PF. Passa più volte da una scheda all'altra | CA e PF uguali nelle due schede e fermi | alta |
| M25 | 1440 IT, 375 IT | PC → anello con attivazione «Luce» e tratto «Voce degli Spiriti della Luna Nuova» → dettaglio | Il tratto si legge fino a «Nuova» | bassa |
| M26 | 1440 IT, 375 IT | PC → background personale: bonus da Robustezza ad Agile, con Robustezza presa al 3° → rimetti Robustezza | Nota di sospensione, poi PF uguali a prima. Piano e stampa concordano | media |
| M27 | 1440 IT, 375 EN | PC con una Sapienza dal nome «A $& {B}» → Azioni di abilità → Ricordare Conoscenze | Il nome è scritto uguale, senza sostituzioni | bassa |

## Blocco 7. Con login

GM su 5181, giocatore su 5182, account di prova. Le fixture vanno seminate con un **id nuovo** (`mutate: c => { c.id = 'qa28-…'; }`). Dopo l'ingresso in sessione aspettare 15 s prima di leggere il registro.

**Prima di G1-G7 il coordinatore deve pubblicare le regole di Firestore della #789.** Senza, quelle righe falliscono per forza.

| # | Dove | Passi | Atteso | Gravità |
|---|---|---|---|---|
| G1 | GM 1440 IT, giocatore 375 EN | Tavolo pieno: due combattenti (uno dal bestiario), iniziativa del giocatore, ordine cambiato a mano, una carta dei critici, un dono di monete in attesa. GM: «Elimina sessione» → «Sì, elimina per sempre» | GM: «Sessione CODICE eliminata.», schermata senza sessione, nessuna «Sessione recente». Giocatore: «The session was deleted: you are no longer connected.», non «rimosso»; personaggio intatto | bloccante |
| G2 | GM 375 IT, giocatore 1440 IT | Come G1, col giocatore sulla **scheda**. Prima prova Annulla | Annulla non cambia nulla. Poi stesso avviso sulla scheda. A 375 testata e conferma senza scorrimento | alta |
| G3 | GM 1440 IT | «Chiudi sessione»; «Usa codice» → «Elimina sessione» | Avviso di riuscita, campo svuotato. Con quel codice il giocatore non rientra | alta |
| G4 | GM 1440 EN | Rete offline subito dopo la conferma. Poi ricarica, rimetti la rete, «Resume deletion» | «This session is being deleted…», nessun «Riapri». Alla ripresa riesce | alta |
| G5 | GM 1440 IT | Rete offline **prima** della conferma | Entro 20 s «Eliminazione non completata: controlla la connessione e riprova.» Il tavolo resta com'era | media |
| G6 | 1440 IT, 375 IT | Dal giocatore, linguetta GM: il codice del tavolo; poi `00000000`. Sessione senza GM | «Solo il GM che ha creato la sessione può eliminarla.» «Non c'è nessuna sessione con questo codice.» Senza GM il pulsante non c'è | alta |
| G7 | 1440 IT | Secondo dispositivo del GM sullo stesso tavolo, elimina dal primo | Il secondo passa per «in eliminazione» e arriva alla schermata senza sessione, senza banner rosso | media |
| G8 | Giocatore 1440 IT, GM 375 IT | `G-bardo-composizioni-L5` in sessione → Effetti situazionali → «Le mie offerte» → Offri agli alleati. Offri Inno di Coraggio, poi Inno di Raduno. Un altro giocatore accetta | Voci: Inno di Coraggio, Benedizione, Inno di Raduno. Raduno sostituisce Coraggio. Il compagno riceve +1 a CA e tiri salvezza e resistenza 1 ai danni fisici | alta |
| G9 | Giocatore 375 IT | Continua: ritira l'offerta. Poi `QFA-14-bardo-spenti-L10`: Inno di Coraggio con durata 4 | Il compagno la perde. Durate 1, 3 e 4; con 4, «4 round rimasti» e «Ritira» | alta |
| G10 | Giocatore 1440 e 375 IT | Continua da G8: porta il Bardo al 3° con il modulo aperto su Inno di Raduno | Inno di Raduno sparisce e il modulo si chiude. Restano Inno di Coraggio e Benedizione | media |
| G11 | 1440 IT, 375 IT | `O3S1-guerriero-armi-L8` con un compagno (due account) → Vendita: Spada d'Arme, Metà Prezzo, Cassa comune → Vendi | **Due account:** 50 mr in tutto, 25 al compagno e 25 al venditore. Una sola spada tolta. **Tre membri** (serve un terzo account; prova automatica in arrivo): 16, 16 e 18 al venditore | alta |
| G12 | 1440 IT, 375 IT | Come G11 con la rete interrotta: Vendi, aspetta 20 s, rimetti la rete, Riprova | «Vendita in sospeso», spada ×1, quote leggibili. **Due account:** 25 e 25. **Tre membri** (prova automatica in arrivo): 16, 16 e 18. Dopo «Riprova»: 50 mr, una spada tolta, nessuna quota doppia | alta |
| G13 | 1440 IT, 375 IT | Come G11, ma da una seconda scheda esci dalla sessione, poi Vendi nella prima | «Non sei più nella sessione». Spada ancora in lista, monete invariate | alta |
| G14 | 1440 IT | Come G11, ma dalla seconda scheda entra in un tavolo con un solo compagno | «La sessione è cambiata. Scegli di nuovo come dividere il ricavato.» Con Cassa comune: 25 mr per ciascuno | media |
| G15 | GM 1440 e 375 IT | Kyra 20, Orco 17, Goblin 15, Valeros 12. Turno a Kyra, passa, rimuovi Orco; sposta Goblin sopra Kyra. Tre volte «Passa al successivo» | Valeros round 1, Goblin round 2, Kyra round 2. Righe leggibili a 375 | alta |
| G16 | GM 1440 IT, 375 IT | Orco con Spaventato 2 e danno persistente: passa il turno dalla pagina del GM, poi dalla scheda | Spaventato 1. Promemoria del danno persistente coi suoi pulsanti, senza coprire altro | alta |
| G17 | GM 1440 IT, 375 IT | «Tesoro»: 3 mo a testa, consegna. Poi due schede del GM aperte su Tesoro e consegna dalla prima | **Due account** (un membro): registro 3 mo, poi 6 dopo la seconda consegna. **Tre membri** (due giocatori; prova automatica in arrivo): 6 mo già alla prima. Sempre: monete arrivate una volta sola; la seconda scheda dice «Invio in corso in un'altra scheda del browser…» e poi non propone di nuovo l'invio già fatto | alta |
| G18 | Giocatore 1440 e 375 IT | Collegato a un tavolo, apri `/join?code=ff001122` | Avviso con FF001122 leggibile. «Disconnetti» lascia il codice nel campo, senza ingresso automatico | media |
| G19 | 1440 IT, 375 IT | (a) PG modificato con la rete interrotta → Menu → Esci → Esci, dalla stessa scheda del browser: il salvataggio è in volo. (b) Lo stesso da una seconda scheda dello stesso account: la modifica è solo in coda | L'uscita è bloccata e l'avviso nomina il PG non salvato. (a) Dopo circa 10 s: «Annulla», «Esporta i personaggi» ed «Esci», **senza** «Esci senza salvare» (deciso dal coordinatore; correzione in arrivo, su `c022a9449` l'avviso è ancora generico). (b) Subito: c'è anche «Esci senza salvare». Tutto si legge e si raggiunge | alta |

## Secondo ricontrollo

Voci B1250-B1297 del [registro](../BUG-REGISTRO.md), corrette dopo il primo ricontrollo. I numeri da B1254 a B1260 non esistono.

- **B1250-B1286: eseguite** su `d5d1830b7`. Esiti in [blocco 1](qa-28-ricontrollo2-1.md) (comportamento e pacchetti), [blocco 2](qa-28-ricontrollo2-2.md) (aspetto) e [blocco 3](qa-28-ricontrollo2-3.md) (login). Tutte OK, salvo B1282 a 375 IT, che ha dato B1289, e B1270, non provabile dall'app.
- **B1263, B1293 e B1297: eseguite** su `08ae806c8`, con due account. Tutte OK: [ricontrollo 3](qa-28-ricontrollo3-login.md), che elenca anche le combinazioni di B1293 non provate.
- **B1287-B1292 e B1294-B1296: provate dal revisore** in Chromium, senza accesso vero, prima dell'unione. Su `4991c159e` tornavano tutte tranne due: in B1291 i dadi sparivano a tiro fermo, in B1287 si perdeva il clic a filo della barra. Corrette e riprovate su `e51bfa31d`: dadi visibili in 383 catture su 383, nessun clic perso su 116. Non provati: telefono vero, tastiera virtuale, Safari e Firefox. Le prove di chi ha scritto la correzione sono in [difetti-qa28-f-codex.md](difetti-qa28-f-codex.md).
- Passi e attesi di B1250-B1286 vengono da [difetti-qa28-b-codex.md](difetti-qa28-b-codex.md), [difetti-qa28-d-codex.md](difetti-qa28-d-codex.md) e [difetti-qa28-e-codex.md](difetti-qa28-e-codex.md). Valgono le regole di lettura e l'atteso comune di «Come usarle».
- **Login.** «No» = si fa senza accesso. «Finta» = basta la sessione finta di `scripts/qa/sessione-finta.mjs`. «GM», «Giocatore» o «Entrambi» = accesso vero, con le porte e le cautele del blocco 7.
- «Tab» = raggiungere il comando da tastiera: col mouse il contorno può non comparire.
- Pacchetto = Menu → Pacchetto personalizzato, su un profilo vuoto.

| Voce | Dove | Login | Passi | Che cosa guardare |
|---|---|---|---|---|
| B1250 | 1440 IT | No | `Q29-ladro-rissoso-L5`: Tab fino alla barra dei PF a 58/58, poi a 48/58 e con 7 PF temporanei | Contorno intero sui quattro lati anche a PF pieni. A 375 la testata è un'altra: non si prova |
| B1251 | 1440 IT, 375 IT | No, Finta per il tavolo | Tab su: punto eroe pieno, Compra, +5, +10 e i due Applica dei PF (Q29); − e + dello Stendardo (`O3S2-comandante-stendardo-L5`); «Passa al successivo» (tavolo) | Contorno staccato dal pulsante e ben visibile sul fondo; il pulsante non sembra solo rimpicciolirsi |
| B1252 | 1440 IT, 375 IT | No | Q29 con `addFeat(c,'Alchemical Crafting',2)` → Creazione → prima casella delle formule → Tab su una formula → Invio | La formula resta segnata in rosso mentre ha ancora il fuoco, dentro il contorno chiaro. Conferma si accende |
| B1253 | 1440 IT, 375 IT | No | Q29 → piano → Background: Tab dall'elenco al dettaglio. A 375 anche Lignaggio | Si capisce quale riquadro ha il fuoco: quattro lati visibili su entrambi, anche col dettaglio fisso in basso |
| B1261 | 1440 IT, 375 EN | Giocatore, serve un tavolo del GM | `/join` e poi Menu: codice valido, rete staccata, «Entra nella sessione», aspetta lo sblocco (circa 20 s), premi di nuovo | «Errore di connessione alla sessione» tutte e due le volte, mai il testo sulle regole Firestore |
| B1262 | 375 IT, 375 EN | Giocatore e GM | Codice inesistente in `/join`, poi in «Entra come GM» e nel pannello GM. Non scorrere dopo il clic | Il messaggio compare accanto al pulsante premuto, sopra la barra fissa |
| B1263 | 1440 IT, 375 IT | Entrambi | Giocatore già stato al tavolo e disconnesso: rete staccata, «Entra nella sessione», dopo l'errore riaccendi la rete senza toccare altro. Ripeti cambiando il codice dopo l'errore, a rete ancora staccata, poi riaccendila: nei circa 20 s di attesa codice e personaggio sono bloccati | GM e giocatore concordano: o è entrato per tutti e due, o è fuori per tutti e due. Col codice cambiato il vecchio tentativo non lo fa entrare |
| B1264 | 1440 IT, 375 EN | Entrambi | Giocatore con due schede aperte; il GM lo rimuove, anche mentre parte un tiro | Solo «Il GM ti ha rimosso dalla sessione.». Nessun lampo rosso e nessun «Missing or insufficient permissions» in console |
| B1265 | 1440 IT, 375 IT | Entrambi | Il giocatore tira iniziativa, il GM lo rimuove, lui rientra con un altro personaggio. Poi il GM svuota il registro | Il nuovo personaggio parte da 0, prima e dopo la pulizia. Una semplice disconnessione conserva invece il punteggio |
| B1266 | 1440 IT, 375 IT | GM o Finta | Pannello GM → Tesoro | Testi ed etichette staccati dal bordo in Monete, Destinatari e Oggetto, anche nei riquadri interni |
| B1267 | 1440 IT, 375 IT, 375 EN | No | (a) `O3S1-comandante-offerta-L5` con il solo oggetto personalizzato a Prezzo 0 → Equipaggiamento → Vendita. (b) `Q32-guerriero-cavaliere-aquila-L8` → Vendita: scegli l'unica spada, Tab su «+ Aggiungi», Invio | (a) «Nessun oggetto con un Prezzo da vendere» si legge intero. (b) Il fuoco passa a «Prezzo di vendita» della spada |
| B1268 | 1440 IT, 1440 EN, 375 IT | Giocatore o Finta | Apri il Menu senza sessione attiva | Il segnaposto del codice si legge intero; il pulsante può stare sotto |
| B1269 | 1440 IT, 375 IT | Entrambi | Il GM dona 3 mo; entro 8 s il giocatore preme «Usa questa scheda in sessione» da un altro personaggio | L'avviso del dono resta fino a 8 s dall'arrivo, poi sparisce. Cambiando tavolo sparisce subito |
| B1270 | – | – | Non si ottiene dai comandi dell'app: serve un diniego a un membro ancora presente | Coperta solo da `gmSessionDeleted.test.ts`. Nel browser segnare NP |
| B1271 | Tutte | No | Pacchetto → background con abilità «Foo»; poi un conflitto fra due schede sulla stessa voce | Il motivo va a capo per intero; Annulla e Salva mai tagliati, a 375 alti 44 px |
| B1272 | 375 IT, 375 EN | No | Pacchetto → arma, armatura, scudo, poi bonus e compagno: scorri ogni modulo fino in fondo | Nessun campo visibile sotto la barra fissa; l'ultimo campo si raggiunge |
| B1273 | 1440 IT, 375 IT, 375 EN | No | `Q12-bardo-composizioni-L20` → Libro → Preparazione giornaliera: fine della carta di Guarire e inizio della successiva | Tre righe di anteprima, nessuna quarta riga che spunta o copre la carta dopo |
| B1274 | 1280, 1301, 1440, 1600, 1601 e 1920, IT ed EN; 375 IT | No | `H-guerriero-oggetti-con-modalita-L16` col nome «Cavaliere della Grande Torre di Mezzanotte» | A nessuna larghezza il nome ha meno spazio che a 1280. Lingue, sensi e caratteristiche non si toccano. A 375 testata come prima |
| B1275 | Tutte | No | `O3S3-guerriero-rune-armatura-scudo-L8` con `addFeat(c,'Sudden Charge',1)`, `addFeat(c,'Double Slice',1)`, `addFeat(c,'Shield Wallop',6)` e `addFeat(c,'Sudden Leap',8)` → Azioni: Classe, Offesa, Movimento. Poi `O3S2-esemplare-spunte-L12` → Classe | Classe comprende Colpo Reattivo e Parare con lo Scudo. Carica Improvvisa e Balzo Improvviso stanno in Offesa e in Movimento, Doppio Taglio e Scudata (Shield Wallop) solo in Offesa. Evitare lo Sguardo non è in Offesa ma resta in Tutti. Esemplare: otto azioni di Classe. Il numero sul filtro è quello delle righe |
| B1276 | Tutte | No | Stesso Guerriero con due Scudi d'Acciaio senza rune: togli 5 PF due volte (10/20), poi apri la scelta dello scudo | «Rotto» (EN «Broken») sulla carta e nell'elenco, mai «Danneggiato» |
| B1277 | Tutte | No | Dallo stesso PG, in Difesa: (a) scegli dall'elenco la copia da 10 PF (da sola l'app propone quella integra); (b) la sola copia riposta è a 0 PF; (c) la sola copia è concessa e inattiva (in `mutate`: `grantedBy: 'feat:x'`, `grantedInactive: true`). Ripeti (c) con un'armatura | (a) «Usa la tua copia»: torna al braccio a 10 PF. (b) e (c) «Aggiungi gratis»: copia nuova e intera in uso, monete invariate, la vecchia resta nello zaino. Compra resta distinto |
| B1278 | 1440 IT, 375 IT, 1440 EN | No | Q29 con background del pacchetto che dà «Robustezzza»: piano, stampa e Talenti (a 375 Altro → Talenti). Correggi in «Robustezza», ricarica, scendi al 4° e risali al 5° | Prima: «Talento del background non riconosciuto.», non fra i talenti liberi. Dopo: PF 63, il refuso non c'è più in piano, stampa e Talenti, Robustezza una volta sola. In Talenti il totale è uguale alle righe: una riga e «1 totali» scegliendo il background dal piano, che toglie il talento di quello precedente; due righe e «2 totali» solo scrivendo l'id del background nel salvataggio, dove resta Studente del Canone |
| B1279 | 375 IT, 375 EN, 1440 IT | No | `O3S1-guerriero-armi-L8` → Armi → Opzioni arma della spada → Danno extra | Il selettore del bonus si legge intero; quello del tipo può andare a capo |
| B1280 | 1440 IT, 375 IT | No | Q29: più attacchi col Pugno, poi Tiri recenti | Il totale a destra è chiaro e leggibile, anche a due cifre; il fallimento critico conserva il suo colore |
| B1281 | 375 IT, 375 EN | No | `O3S3-chierico-forma-angelica-L13` → Riti → apri il browser | Titolo «Browser riti» (EN «Ritual Browser») ed elenco di soli riti. Dagli incantesimi il titolo resta quello di prima |
| B1282 | 375 IT, 375 EN | No | `O3S3-alchimista-bomba-progetti-L5` → Altro → Equipaggiamento → Creazione | Titolo e pulsante dei progetti staccati dai due bordi (12 px) |
| B1283 | 1440 IT, 375 IT, 375 EN | Finta o GM | `/gm/monsters`, Iniziativa: PNG con nome lungo, PF non impostati, Spaventato 1 | «PF» scritto una volta sola; la barra resta abbastanza larga da leggere e apre i comandi dei PF |
| B1284 | 820 e 1440 IT, 375 IT | No | `Q25-monaco-dinamo-L10` → finestra di classe → Posizioni | Carte scure come la finestra, anche quelle attive o non disponibili; descrizione e distintivi leggibili |
| B1285 | 1440 IT, 375 EN | No | Pacchetto → due background che danno «Attack of Opportunity» e «Cat’s Luck» (apostrofo curvo); assegnali a Q29 uno alla volta | Il talento è attivo in piano e stampa, col nome di oggi (Colpo Reattivo per il primo), senza «non riconosciuto» |
| B1286 | Tutte | No | `O3S3-guerriero-rune-armatura-scudo-L8`, in `mutate` una copia liscia di Corsaletto, Scudo d'Acciaio e Spada Corta **prima** di quelle con rune. In Difesa e in Armi scegli ciascuno → «Usa la tua copia». Ripeti con tutte le copie riposte | Restano in uso Corsaletto Resiliente +2 (CA 26, +6), scudo Animato a 20/20 e Spada Corta +2. Sempre due copie di ognuno e 15 mo. Con tutto riposto vince la copia con rune |
| B1287 | Tutte | No | Pacchetto → + Arma personalizzata: Tab da Nome a Tratti, scrivi «Agile», prosegui fino ad Annulla e torna con Maiusc+Tab. Ripeti con Background. Poi Compagni → Nuovo: scorri finché di «+ Speciale» restano pochi px sopra la barra e premilo, col mouse e a 375 col tocco | Il campo a fuoco è sempre tutto sopra la barra, anche mentre si scrive. Un solo clic a filo della barra aggiunge il blocco e il pulsante non si sposta sotto il puntatore |
| B1288 | 1440 IT, 375 IT, 375 EN | No | Q29 → aggiungi bonus (a 375 da Stato) → Libreria → Nuovo → Aggiungi effetto, Nome vuoto. Poi scrivi il nome. Riapri e scrivi solo il nome | Salva spento e nella barra «Dai un nome al bonus.» (EN «Give the buff a name.»). Col nome il messaggio sparisce e Salva si accende. Solo nome: «Aggiungi almeno un effetto.», nella barra |
| B1289 | 375 IT, 375 EN | No | `O3S3-alchimista-bomba-progetti-L5` → Altro → Equipaggiamento → Creazione, coi caratteri veri dell'app caricati | «Formulario» su una riga sola. Restano i 12 px ai due bordi; «Aggiungi formula» si legge intero, alto 44 px |
| B1290 | 1440 IT, 375 IT | No; Finta o GM per il Tesoro | Q29 con `addFeat(c,'Alchemical Crafting',2)` → Creazione → prima casella: porta una formula a filo del bordo basso e raggiungila con Tab. Tesoro a 1440: lo stesso con «Dai le monete», importo inserito, senza inviare | Contorno intero sui quattro lati, anche in basso |
| B1291 | 1440×900, 1440×768 e 1920×900 IT, 375 IT | No | Q29 → Pugno → dadi: Attacco tre volte, CA 1, Danno, Critico. Poi `Q10-mago-maestria-evocazioni-L20` → Catena di Fulmini → Danno | I dadi 3D restano visibili a tiro fermo, anche dopo la CA e col critico (8 dadi con la magia). A 900 px di altezza, dal terzo tiro si leggono il titolo Tiri recenti e due righe intere. A 768 il pannello scorre e ogni comando si raggiunge |
| B1292 | 1440 IT, 375 IT | GM o Finta | Pannello GM → Tesoro, importo vuoto | «Dai le monete» e «Dai oggetto» staccati di 8 px da ciò che hanno sopra |
| B1293 | 1440 IT, 375 IT, 375 EN | Entrambi | Il GM dona 250 mr; entro 8 s il giocatore apre il Menu, poi preme la × dell'avviso | «Monete ricevute» si legge intero: a 1440 accanto al Menu, a 375 sotto, col Menu che si accorcia. La × sta a destra sulla stessa riga. Chiude solo l'avviso; il Menu resta aperto e torna alto |
| B1294 | 1440 IT, 375 IT | No | `O3S3-guerriero-rune-armatura-scudo-L8` → Azioni: Classe, poi 1 Azione, Reazione, Tutti. Con Classe scelta, cerca «reattivo» e svuota la ricerca | Il numero su Classe è sempre quello delle righe: (0) con 1 Azione, (2) con Reazione (Colpo Reattivo e Parare con lo Scudo). Segue anche la ricerca e torna com'era quando la svuoti |
| B1295 | 1440 IT, 375 IT | No | Pacchetto → Compagni → Nuovo → + Azione avanzata | «Descrizione» e «Descrizione italiana» larghe quanto gli altri campi del blocco |
| B1296 | 1440 IT, 375 IT | No | Q29 → Attacchi, carta del Pugno | «ATTACCO» staccato dai valori +13/+9/+5 |
| B1297 | 1440 IT, 375 IT, 375 EN | Entrambi | (a) Giocatore già stato al tavolo e disconnesso, rete staccata: Menu → codice → Collegati a sessione → Torna alla home, poi riaccendi la rete. (b) Lo stesso da `/join`, passando all'elenco dei personaggi. (c) Come (a), ma aspetta l'errore (circa 20 s) e cambia il codice prima di uscire. (d) Restando su `/join`. (e) Dopo (a), ricarica la pagina. Ripeti (a) con un dono del GM appena entrato | (a) e (b) «Sei entrato nella sessione.» (EN «You joined the session.») una volta sola, per 8 s o fino alla ×; col dono, tutti e due nello stesso riquadro. A 375 non copre i pulsanti della home né la lingua. (c) Non entra e nessun avviso. (d) ed (e) nessun avviso. Il GM non ne riceve mai |

**Ordine consigliato.** Non resta niente da fare, salvo B1270, che non si prova dall'app. Per rifarle: senza login prima B1291 e B1287, corrette due volte, poi B1286, B1275, B1278, B1277 e B1285; con login prima B1297 e B1293, poi B1263, B1264 e B1265. Servono due account per le righe «Entrambi», come nel blocco 7; B1261 e B1262 si fanno nella stessa seduta.

## I punti da non perdere

| Punto | Righe |
|---|---|
| Stampa degli incantesimi | B12, B13, S22 |
| Casella del distintivo | B8, B14 |
| Tavolo del GM a 1440 e 375 | G1, G2, G15, G16, G17, M11 |
| Righe degli innati | P1, P2, P3 |
| Scudo Benedetto | S1, S2 |
| Editor dei mostri | M4, M5, M6, M7 |
| Avvisi degli archivi | M12 |
| Fabbricazione | S6, P22, P23 |
| Condizioni | S3, S25, T6, T7, T8 |
| Due schede dello stesso personaggio | M1, M2, M3, M23, M24 |
| Zaino, contenitori, acquisto a lotti | S7-S13, T22, T23 |
| Contenuti personalizzati | M13-M26 |
| Sensi condizionati e nomi lunghi | S18 |
| Attributo negativo del compagno da tastiera | T12 |
| Nomi di oggetto più lunghi e tendine delle rune | S14, S29, S30, S15, S16, S17 |
| Ricerca coi nomi italiani di prima | T27, T28, T29, T30 |
| Testi e debilitazioni del Ladro | L1, L2, L31, L7, L8, L9, L13, L14 |

## Righe tolte

Le sezioni guardate sono 329, in 238 report entrati dopo `becd2811d`. I report `difetti-*`, `seguiti-g4-*` e `vendita-divisa` sono citati senza il suffisso `-codex` del nome del file. I numeri dopo «r.» sono righe del report.

| # | Che cosa | Motivo |
|---|---|---|
| 1 | Report in `archivio/recuperati/` legati a PR fino alla #782, e QA n235-n275 | precedono il deploy, già passati dal QA di allora |
| 2 | Sezioni che dicono «Niente» o «Nessuna schermata»: `atteso-calcolato`, `banco-buchi`, `banco-veloce`, `cert-atteso`, `cert-l4`, `cert-l5`, `cert-l7`, `ci-matrice` (4), `fast-check`, `formule-uniche`, `maschera-oracolo`, `nightly-rossi`, `oracolo-oggetti`, `progresso-banco`, `test-zone-1`, `2b`, `3b`, `4b` | nulla da guardare |
| 3 | `bug-banco-3` (2), `difetti-4a`, `4b`, `4e`, `fix-b828`, `difetti-z2-distintivi`, `difetti-u4a` (5 sezioni su 6), `difetti-z2a-tavolo` (5 sezioni), `difetti-z4a` r.455, `tre-regole` r.74 | nessun effetto visivo, flusso provato nel DOM |
| 4 | `cert-l8`, `cert-l10`, `cert-l11` | coperte da `certificazione.mjs` |
| 5 | `cert-l6` | è un rimando: la chiave del Ladro è L11-L12, l'Animista L20, Kreighton L21, le formule P22 |
| 6 | `cert-l3`: 154 righe al 2°, 33 al 4° e filtri | conteggi di elenco, già nei test; resta la tendina (L10) |
| 7 | `cert-l0` (2 ricette), `ripasso-794` | doppioni di `fix-bug-banco-1`: L22, L23 |
| 8 | `cert-l1` 3, `bug-banco-4` r.89 sul Ladro | doppioni fra loro: L10, L19 |
| 9 | `bug-banco-4` r.89 sul resto e r.184 | elenco generico senza PG né numeri; nomi e stampa stanno in S14-S17 e B12 |
| 10 | `difetti-4d` (2) | senza PG né numeri; discesa e risalita sono in L1, B9, B18 e in `qa:flussi` livelli |
| 11 | `difetti-4f` (6 punti), `difetti-4g1` (4), `difetti-4g1b` (5) | numeri provati nel DOM, nessuna fixture, nessun aspetto cambiato |
| 12 | `difetti-4c`, primo punto | un solo bersaglio: assorbito da P21 |
| 13 | `difetti-z2-cloud`, `difetti-z2a-account` (gli altri punti) | vogliono risposte del cloud fabbricate (`invalid-argument`, quota, copie di pari data): non si ottengono dalla UI. Provate nel DOM; resta G19 |
| 14 | `difetti-z2a-tavolo`: risposte trattenute o negate | stesso motivo; restano i percorsi veri G15-G18 |
| 15 | `fix-nomi-1` 4 («Stocco») | superata da `nomi-lotto5`: oggi è «Spada da Lato» |
| 16 | `nomi-lotto4`: sorgente divina, Taumaturgo, bacchette, linguetta Forma | finestre già in `qa:lingua-layout` |
| 17 | `nomi-lotto5`: finestre di Inventore, Campione e Alchimista | stesso motivo |
| 18 | `telefono-nuova`: vista per vista, ingombri, avvisi a 375×667 | coperti da `qa:lingua-layout` (percorsi `telefono-*` e «avvisi») |
| 19 | `telefono-nuova`, `telefono-spazio`: confronti con basi vecchie (`fb791c402`, `64e4e0c5e`, `18f5932c4`) | basi superate |
| 20 | `telefono-spazio`: lampeggio alla pressione, copie da 40 voci | già provato a mano su Chromium nel lotto |
| 21 | `fix-modali-1` 8, 11, 13, 15 | controlli di «come prima» |
| 22 | `testi-it-banco`, terza riga | testo coperto da `companionSupport.test.ts` |
| 23 | `tre-regole`: versioni precedenti della stessa ricetta | sostituite dall'ultima: L26, S19, S20, S21 |
| 24 | `tre-regole` r.310 (Atletica con Stratega Atletico) | chiede For +3 e Int +4 senza dire quale PG; Q19b ha +0 e +5 |
| 25 | `tre-regole` r.228, Bomba d'Atrofia | stesso percorso di L26, tiri già provati nel DOM |
| 26 | `cert-l9`: stampa di rogue-01 al 9° | è un PG del banco, non una fixture; le competenze in stampa stanno in L27 |
| 27 | `difetti-z4a` r.125, r.199, r.268: tipo di resistenza svuotato, condizioni su difese e nuoto | varianti di M20, M21 e S18 |
| 28 | `seguiti-g4-scheda` r.300 e la parte su Guerriero e Cinetista | senza passi né numeri; provati sulla scheda nel DOM |
| 29 | Revisioni 786, 787, 789, 790, 794, 798 | nessuna riga oltre a quelle dei loro lotti |
| 30 | `seguiti-in-attesa`: limiti noti (doppio «Vendi» nello stesso istante, ricevuta dei doni, copie `pf2e-damaged:`) | noti e in attesa di decisione, da non segnalare di nuovo |
| 31 | Punti decisi in `DECISIONI-UTENTE.md` | comportamenti voluti |
| 32 | Giro base di sessione e stampa del chierico in inglese | QF-35…40 e QF-17 |

Nelle ricette tenute i nomi superati dei report sono riscritti con quelli di oggi (per esempio Liana Intralciante, Raffica di Forza, Caduta Felina).

## Punti dubbi

1. **Testo del Furfante (L7): risolto.** Vale la regola: fino alla **fine** del tuo prossimo turno e, col critico, contro **tutti** gli attacchi in mischia. Corretto nel lotto del Ladro (B1073); L7 è ora un controllo.
2. **Bardo senza finestra di classe (B25).** Il nome della classe apre «Nessuna meccanica speciale per questa classe.», mentre libro, composizioni e musa esistono altrove. Non so se è voluto: in `DECISIONI-UTENTE.md` non ne ho trovato traccia.
3. **Forma dei nomi con le rune (S14): risolto.** Il lotto ha scelto «Spada d'Arme Poderosa +1».
4. **Righe con valori «da misurare» (B24, B25, L13): risolto.** I valori misurati nel QA 28 sono nelle righe.
5. **Nomi superati in QA-FISSO: risolto.** Riscritti con quelli dell'app di oggi, comprese le sezioni della scheda «Nuova» a 375.
6. **M12 scrive nell'archivio dalla console.** La UI non produce quel guasto. È l'unica riga che esce dalla regola «stato solo dai comandi dell'app».
7. **Righe per sessione.** Il brief ne chiede circa 30, `COORDINATORE.md` al massimo circa 20. Ho seguito il brief: con 20, si prendono le prime 20.
8. **Testi in ritocco (L1, L23, L31): risolto.** Le tre forme sono uguali a quelle del codice su `c022a9449`.
9. **Attesi che precedono l'app.** G19 (a) descrive la correzione in arrivo; G11, G12 e G17 con tre membri aspettano la prova automatica.

## Come ho controllato gli attesi

- I numeri vengono dalla regola (descrizioni del JSON) o dai report. Quelli di Ladro e Bardo su PF, attacco, danno, slot, debilitazioni e CD di classe li ho confrontati con le funzioni di calcolo dell'app, lanciate sulle fixture: nessuna differenza, neppure per L3, L5, L8, L9 e L15 (racket o arma aggiunti in memoria). Gli effetti accesi (Inno, bombe con extra) e la Katana a due mani (L4) sono solo da regola o da report.
- CD e attacco degli incantesimi sono solo da regola: 10 (o 0) + livello + competenza + Carisma.
- I conteggi di B22 (756, 40, 104, 88) sono ricontati sui JSON: gli incantesimi occulti che non sono riti. Il 757 di prima contava anche il rito Baccanale.
- I nomi italiani citati vengono dai dati e da `it.ts` di questa base, salvo le righe dei due lotti.
- **Lotto del Ladro**, funzioni di calcolo lanciate su `5c3ba68d7`: spunte e numeri di L1, L2, L9, L13, L14 e L31 (CD 35, Katana +26). I testi vengono da `testi-racket-codex.md` e dal codice di quel commit.
- **Lotto dei nomi**, funzioni lanciate su `707531cae`: tutti i nomi di S14, S29, S30, T27, T29 e T30 e i numeri di S29. Le sette ricette di `nomi-ricerca.md` ci sono tutte: 1 e 2 in S29, 3 in S30, 4 in T27, 5 in T29, 6 in T30, 7 in T28.
- **Correzioni dopo il QA 28**, controllate su `c022a9449`:
  - con le funzioni dell'app sulle fixture: le tendine e la Dedizione concessa di L10 e L20 (anche con gli aumenti cambiati), B21 al 10° e all'11°, la risorsa e i PF di B24, B28 con e senza Archetipo Gratuito, la Velocità di S24;
  - nel codice: L12, L30, B12, S14, T30, M21, la stampa di S24, le quote di G11 e G12, l'avviso di oggi in G19;
  - solo dai report del QA 28: le altezze di L13, dove si vede la risorsa di B24, B25 a 375, i tempi di G19 e gli esiti a due account di G11, G12 e G17.
  - nel browser, con le ricette corrette: L10, L20 e B28 a 1440 e 375 in italiano. Tornano tutte e tre.
- Non eseguiti da chi scrive le ricette: il resto delle righe nel browser, suite, build, audit.

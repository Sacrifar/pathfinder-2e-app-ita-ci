---
name: test
description: Test dell'app come un utente nuovo a cui non è stato spiegato nulla, poi report sui punti deboli e su cosa non è chiaro. Usare con /test [profilo:] [area o obiettivo], es. "/test creare un guerriero di livello 3" o "/test principiante: creare un guerriero".
---

# /test — primo utente, zero spiegazioni

Obiettivo: usare l'app come una persona che la apre per la prima volta, senza documentazione né conoscenza del codice, e produrre un report onesto su attriti e punti poco chiari. **Non correggi nulla in questa fase.**

Argomento (`$ARGUMENTS`): `[profilo:] <area o compito>` (es. "creare un personaggio", "scheda incantatore", "esportazione", oppure "principiante: creare un guerriero"). Il profilo è la prima parola prima dei due punti, se è uno di quelli della sezione «Profili»; senza profilo vale «giocatore». Se l'area è vuota, usa l'obiettivo tipico del profilo (sezione «Profili»).

## Regole di ingaggio

1. **Dimentica quello che sai.** Non leggere sorgenti, AGENTS.md, docs/ né commit per capire come si usa l'app. Ti è permesso solo ciò che vede un utente: schermo, testi, tooltip, messaggi d'errore. (Il codice si legge solo dopo, in fase di fix.)
2. **Profilo:** recita il profilo scelto (sezione «Profili» qui sotto; default «giocatore»): sai e non sai solo ciò che dice il profilo, e annoti ciò che il profilo ti chiede di annotare. Ha sempre un obiettivo concreto e non vuole leggere manuali.
3. **Ragiona ad alta voce nel log:** per ogni passo annota cosa ti aspettavi, cosa hai visto, se hai esitato, se hai sbagliato strada.
4. **Annota ogni attrito**, anche piccolo: etichetta ambigua, pulsante non trovato, azione senza feedback, stato perso, termine inglese/italiano incoerente, errore in console, layout rotto, scelta bloccata senza spiegazione, numero che non capisci da dove venga.
5. Prova anche i percorsi sbagliati di un utente reale: indietro, ricarica pagina, campo vuoto, cambio di idea a metà, cambio lingua, finestra stretta.

## Profili

Uso: `/test [profilo:] <area>`. Tester tutti uguali vedono gli stessi problemi: cambia il profilo tra un giro e l'altro sulla stessa area. Le regole di ingaggio valgono per tutti; il profilo cambia chi sei, cosa sai, cosa annoti e a che larghezza lavori.

### giocatore (default)
- **Chi è**: giocatore di Pathfinder 2e italiano, che conosce le regole del gioco ma non questa app.
- **Sa / non sa**: sa cosa sono classi, talenti, CA, tiri salvezza, azioni; non sa dove stanno le cose nell'app né le sue convenzioni.
- **Obiettivo tipico (area vuota)**: creare un personaggio da zero e arrivare a una scheda giocabile.
- **Annota in particolare**: ogni attrito generale (vedi regola 4): etichette ambigue, feedback mancante, numeri di cui non si capisce l'origine, incoerenze inglese/italiano.
- **Viewport**: desktop (default del browser integrato).

### principiante
- **Chi è**: giocatore con poca esperienza di Pathfinder 2e (qualche sessione), che ha sempre usato la scheda di carta e apre l'app per la prima volta (decisione utente 2026-11-18: le regole base del gioco le sa per forza).
- **Sa / non sa**: conosce le regole base: caratteristiche, competenze (A/E/M/L), azioni e reazioni, tiri salvezza (Tempra/Riflessi/Volontà), CD, condizioni comuni, ranghi degli incantesimi. Non conosce le opzioni rare, gli archetipi e il funzionamento dell'app; non sa dove l'app mette le cose né in che ordine vanno fatte le scelte.
- **Obiettivo tipico**: creare il proprio personaggio e usarlo al tavolo, capendo dove l'app ha messo ciò che ha scelto.
- **Annota in particolare**: dove l'app non fa capire cosa fare dopo (scelte nuove senza avviso, ordine dei passi); testi dell'app (non del gioco) poco chiari; incoerenze di nome tra punti diversi dell'app; quando si sente di aver "sbagliato" senza accorgersene o di non poter tornare indietro. NON segnalare come problema il gergo delle regole base (sigle di competenza, TEM/RIF/VOL, CD di classe…).
- **Viewport**: desktop.

### pathbuilder
- **Chi è**: giocatore esperto di Pathbuilder 2e (l'app mobile) che passa a questa app e vuole fare le stesse cose più in fretta.
- **Sa / non sa**: conosce a memoria il flusso di Pathbuilder (builder a passi, schede "Home / Skills / Spells / Equipment / Feats", modifica rapida, esportazione); non sa niente di questa app. Non leggere né citare codice o file di riferimento: il confronto è dalla memoria d'uso.
- **Obiettivo tipico**: ricreare un personaggio che conosce bene (livello 5-10, una classe incantatrice o con molte scelte) e usarlo in una sessione.
- **Annota in particolare**: dove cerca una funzione nel posto di Pathbuilder e non la trova; le differenze che lo rallentano (più passi, scelte nascoste, scorciatoie mancanti, nomi diversi); le cose che qui sono meglio. Segna ogni voce come «differenza che rallenta» o «differenza neutra».
- **Viewport**: desktop e una passata a 375×812.

### telefono
- **Chi è**: giocatore al tavolo che usa solo il telefono, in piedi o in mano.
- **Sa / non sa**: conosce le regole; non ha mouse né tastiera comoda, non esiste hover, i bersagli piccoli sono difficili da toccare.
- **Obiettivo tipico**: aprire un personaggio già fatto, leggere i valori principali, fare un tiro, cambiare PF e una condizione, tutto con una mano.
- **Annota in particolare**: bersagli di tocco troppo piccoli o troppo vicini, testo troncato o sovrapposto, scroll orizzontale, modali che escono dallo schermo, azioni che dipendono da hover o tooltip, tastiera a schermo che copre i campi, elementi fuori vista senza indizio.
- **Viewport**: solo 375×812 (`resize_window` con preset mobile o 375×812; rilanciare dopo il resize e riverificare il caricamento). Mai la vista desktop. Tocco, non hover.

### al tavolo (facoltativo)
- **Chi è**: giocatore a metà combattimento, ha pochi secondi per turno e il tavolo lo aspetta.
- **Sa / non sa**: conosce regole e proprio personaggio; non ha tempo di leggere né di cercare.
- **Obiettivo tipico**: in un combattimento simulato di 3 round, tirare per colpire e danni, usare un incantesimo, applicare e togliere condizioni, spendere risorse, fare un riposo breve a fine scontro.
- **Annota in particolare**: numero di tocchi/clic per azioni frequenti; se il risultato di un tiro è subito leggibile (totale, componenti, grado di successo); se condizioni e bonus si applicano ai numeri giusti senza ricalcolo a mano; stato perso dopo un'azione o un ricarica; tutto ciò che costringe a lasciare la schermata di gioco.
- **Viewport**: desktop; se l'area è già coperta da «telefono», anche 375×812.

### gm
- **Chi è**: Game Master al tavolo che usa il pannello GM per gestire la sessione mentre i giocatori usano le loro schede (decisione utente 2026-11-25: i test devono coprire anche il pannello GM, non solo la scheda).
- **Sa / non sa**: conosce le regole e il proprio ruolo (iniziativa, mostri, CD, condizioni ai nemici); non conosce il pannello GM dell'app né come i giocatori si collegano.
- **Obiettivo tipico**: aprire una sessione, far entrare un giocatore, mettere in iniziativa giocatori e mostri (dalla libreria o creati), gestire 3 round (tiri dei giocatori che arrivano, PF e condizioni dei mostri, turni), dare un oggetto o monete a un giocatore, chiudere la sessione.
- **Annota in particolare**: cosa il GM vede dei giocatori e quando (tiri, PF, condizioni, CD), ritardi o doppioni dei tiri, passi per le azioni frequenti in combattimento, testi del pannello poco chiari, stato perso dopo una ricarica, differenze tra ciò che vede il GM e ciò che vede il giocatore.
- **Viewport**: desktop per il GM; il giocatore su un secondo client (desktop o 375×812).
- **Login**: servono due account (GM e giocatore). Usa la sessione QA fissa con i login già fatti (5181 GM, 5182 giocatore; vedi docs/QA-PLAYBOOK.md). Non inserire mai credenziali: se i login sono scaduti, fermati e chiedi all'utente.

## Come eseguire l'app

- Dev server: `preview_start` con `{name: "dev"}` (da `.claude/launch.json`), oppure riusa un server già attivo (controlla `curl localhost:5173` / `5174`). Mai avviare server con Bash in foreground.
- Browser: usa il browser integrato (`mcp__Claude_Browser__*`) per sessioni singole. Se più sessioni testano in parallelo, ognuna usa un profilo/porta separati e **un solo agente browser alla volta per profilo** (3 in parallelo hanno causato falsi crash).
- Usa `read_page`/`get_page_text` per leggere, screenshot per i problemi visivi, `read_console_messages` per gli errori. Gli screenshot dei problemi vanno citati nel report.
- Non toccare il repo (niente modifiche, commit, stash).

## Report

Scrivi `docs/ux-reports/UX-<AAAA-MM-GG>-<profilo>-<area-slug>.md` (profilo senza spazi, es. `giocatore`, `principiante`, `pathbuilder`, `telefono`, `al-tavolo`, `gm`; crea la cartella se manca; il nome distinto evita collisioni tra sessioni parallele). Struttura:

```
# Test primo utente — <profilo> — <area> — <data>
Obiettivo provato / profilo / viewport / build testata (commit, porta)

## Esito in breve
Riuscito? Quanto tempo/passi? 3 righe.

## Problemi (ordinati per gravità)
Per ciascuno:
- ID (UX-01…), gravità: bloccante | grave | fastidio | cosmetico
- Dove (schermata/percorso) e passi per riprodurre
- Atteso vs osservato
- Perché un utente nuovo si perde
- Suggerimento (idea, non implementazione)

## Cosa non è chiaro
Termini, icone, flussi che l'utente non ha capito, anche se "funzionano".

## Cosa ha funzionato bene
Breve, per non rompere ciò che va.

## Non verificato
Percorsi non provati e perché.
```

Sii specifico e verificabile: niente "la UI è confusa" senza dire dove e perché. Distingui bug (comportamento errato) da problemi di chiarezza (funziona ma non si capisce).

## Dopo il report

Chiudi dicendo all'utente il percorso del report e i 3 problemi principali. Poi **fermati**: la fase di correzione parte quando l'utente lo chiede, anche in una sessione nuova a cui basta passare il report.

## Fase 2 (quando si dà il report a Claude)

Se ti viene dato un report UX-…:
1. Leggilo e raggruppa i problemi per causa comune (testi, flusso, feedback mancante, bug).
2. Verifica ogni voce nel codice prima di crederci; scarta o declassa quelle non riproducibili.
3. Proponi un piano di fix ordinato per impatto/costo, segnalando le decisioni di design che spettano all'utente.
4. Esegui rispettando AGENTS.md (coordinatore delega i fix, stringhe in en.ts e it.ts, niente commit senza autorizzazione).
5. Riesegui `/test` sulla stessa area per confermare che i punti siano risolti.

# Obiettivi del progetto

**Visione**: una scheda digitale che il giocatore usa al tavolo al posto di quella cartacea, migliore di
[Pathbuilder 2e](https://pathbuilder2e.com/app.html). Il giocatore deve poter **vedere tutto** e i numeri devono essere **giusti**.

Riferimento di confronto: Pathbuilder 2e (web app), personaggio dell'utente "Thandrin Garnom", Barbaro umano 20.

## 1. Numeri corretti

- Ogni valore mostrato (CA, PF, tiri salvezza, Percezione, abilità, CD, colpire/danno, slot, ingombro…) segue le regole Remaster.
- Oracolo: confronto dei valori con Pathbuilder fatto a mano (l'import dei suoi JSON è stato rimosso il 2026-11-12, decisione dell'utente).
- Personaggi di riferimento per ogni classe ai livelli 1, 5, 10, 20 con valori attesi calcolati dalle regole.
- Combinazioni: più dediche, multiclasse con incantatori, bonus dello stesso tipo (cumulo).

## 2. Vedere tutto (parità con Pathbuilder)

- **Colonna Plan**: costruzione livello per livello in un'unica colonna; slot cliccabili (eredità, talenti per tipo,
  aumenti di abilità/caratteristica) con contatore delle scelte mancanti; sotto-scelte come tendine sotto il talento;
  privilegi di classe al livello in cui arrivano; talenti gratuiti ("Free Feat") sotto la loro origine; nascondibile.
- **Selettore talenti**: schede (classe / dedica / archetipo / tutti), selezionabili in alto e non disponibili in grigio
  ma consultabili, dettaglio con tratti/testo/fonte, ordinamento/ricerca/filtro, link alle regole, Svuota.
- **Scheda**: Armi (colpire, danno con rune e materiali, tratti, gittata, tiri, opzioni, rune), Difesa (scomposizione CA,
  scudo), Equipaggiamento (monete, ingombro, contenitori, quantità, investiti), Incantesimi (anche da oggetti, rituali),
  Compagni, Dettagli/note, Talenti raggruppati con testo, Azioni filtrabili, Riposo, Condizioni, Bonus personalizzati,
  Punti Eroe, export PDF/JSON, salvataggio cloud, dadi.

## 3. Meglio di Pathbuilder

- Ricordare le sotto-scelte quando si rimette un talento (Pathbuilder le azzera).
- Ricerca nelle liste lunghe (es. scelta dell'arma).
- Italiano completo; effetti situazionali attivabili che cambiano davvero i numeri.
- Livello su e giù senza perdere scelte.

## 4. Robustezza

- Sweep automatico su classi, ascendenze, eredità, background, talenti (`src/audit/sweep.audit.test.ts`).
- QA nel browser per area; suite completa prima di ogni commit.

## Fasi

1. **Chiusura verifica in corso**: rivedere le correzioni di Codex ai 6 difetti della QA e i risultati dello sweep;
   commit (su richiesta) delle correzioni della revisione (`reviewFixes.test.ts`).
2. ~~Import JSON di Pathbuilder + confronto numerico~~ (rimosso, decisione dell'utente 2026-11-12).
3. **Vista Plan e selettore talenti** alla pari con Pathbuilder.
4. ~~Audit di parità funzionale~~ (esclusa, decisione dell'utente 2026-11-13: la sezione Custom, confrontata in `docs/pathbuilder-custom-confronto.md`, era l'ultima mancanza nota).
5. **Personaggi di riferimento per classe** e test sulle combinazioni.
6. **Pannello GM alla pari con [Pathfinder Dashboard](https://pathfinderdashboard.com/)** (decisione dell'utente 2026-11-15):
   parte appena la fase «Seguiti del registro» arriva al 100% ed è unita in main (avvio già autorizzato dall'utente). Primo passo: analisi completa del sito
   **in ogni minimo dettaglio** (requisito dell'utente: un'analisi superficiale è inutile). Ogni pagina, menu, pulsante,
   finestra, impostazione, stato vuoto/pieno, flusso a più passi e interazione va aperto e annotato, con screenshot e un
   inventario puntuale delle funzioni; niente riassunti per sentito dire. Si divide il sito in aree e ogni area va a una
   sessione propria (lista chiusa di pagine, report per area), poi il coordinatore unisce gli inventari. Browser integrato;
   Claude in Chrome solo se serve un accesso dell'utente. Confronto
   con il nostro pannello GM (`services/gmSession.ts` e componenti GM) in `docs/gm-dashboard-confronto.md`: funzioni
   mancanti, priorità, lotti. Poi implementazione a lotti piccoli come le altre fasi.
7. **Buff degli alleati nella sessione remota** (decisione dell'utente 2026-11-15, parte dopo la fase 6): quando i giocatori
   sono collegati in sessione remota, negli effetti di ogni giocatore compaiono anche, **in blu**, gli effetti che in quel
   momento può ricevere dagli alleati (auree, composizioni del Bardo e simili), così non deve andarli a cercare. Serve la
   **lista completa** delle fonti: primo passo = censimento di tutti gli effetti concessi ad alleati (talenti, privilegi,
   incantesimi, composizioni, auree, oggetti; dai dati Foundry: regole e descrizioni con «allies»/«aura»/«you and allies»),
   in `docs/buff-alleati-censimento.md`; poi quali sono attivi per la sessione (chi li ha, se sono accesi), come arrivano
   agli altri giocatori, e la resa in blu nel pannello effetti (attivabili come gli altri effetti situazionali).
8. **Avvio leggero: spezzare `pf2e-core`** (decisione dell'utente 2026-11-18): la home `/` oggi scarica e analizza tutti
   i dati di gioco (chiusura statica 29,4 MB raw, FCP 3,0 s e 1,7 s di long task su mobile CPU 4x). Analisi con misure in
   [report/analisi-pf2e-core.md](report/analisi-pf2e-core.md). Soluzione scelta: loader sottile, dati caricati da una
   `loadGameData()` asincrona dietro un gate di rotta, getter sincroni invariati. Passi: analisi (fatta); lotto 1 (store dei
   dati e setup sincrono dei test, senza cambio di comportamento); lotto 2 (gate di rotta, SessionQueue, test di fumo);
   lotto 3 (prefetch a idle, traduzioni dentro `loadGameData`, bench in italiano). Fatta quando la home non carica più il
   blob dei dati, le pagine restano corrette e il bench `--confronta` mostra il calo. I lotti 4-6 del report (soffitto
   della home, blob per categoria, descrizioni) sono opzionali e fuori dal 100%.

9. **Certificazione per classe, livello per livello** (decisione dell'utente 2026-12-14): tutte le classi, con tutte le
   sottoclassi di tutti i manuali, poi stirpi ed eredità, background, archetipo libero e Doppia Classe. Una classe è
   certificata quando ogni suo personaggio tiene dal 1° al 20°, in salita e in discesa. Regole del metodo:
   - **atteso indipendente**: la tabella livello per livello la scrive una sessione che non legge il codice (manuali, description
     JSON, AoN se divergono), confrontata in automatico col JSON della classe;
   - **copertura generata dai dati**: ogni sottoclasse, talento di classe e scelta usati da almeno un personaggio (test rosso se
     resta scoperto, così i manuali nuovi entrano da soli); personaggi a seme fisso; proprietà per tutti (su e giù identico,
     ordine delle scelte, salva e ricarica, `migrateCharacter` idempotente);
   - **costruiti come la UI**: i personaggi dei test usano le funzioni che chiamano i componenti; un personaggio per classe
     costruito nel browser dal 1° al 20° deve dare lo stesso salvataggio del test;
   - **controlli su quattro strati**: numeri, scelte offerte, scheda mostrata (testo IT/EN, stampa), salvataggio;
   - **zero eccezioni** per una classe certificata, oppure un test positivo per ogni eccezione, a cricchetto;
   - **interi a ogni PR**, mai a campione; ogni bug trovato dopo in una classe certificata è una «fuga» e il controllo mancante
     si aggiunge per tutte.
   **Pilota**: Ladro e Bardo. Prova del metodo: i bug storici di quelle classi (BUG-REGISTRO) reinseriti in un ramo di prova;
   la certificazione deve farne diventare rossi almeno l'80%, altrimenti si corregge il metodo prima di estenderlo. Sul pilota
   si misura il costo per classe.

## Regole di lavoro

- Sweep, QA e revisioni: a Codex (`gpt-6.1-sol`, tier standard, mai fast); la sessione principale coordina e verifica.
- Mai commit o push senza richiesta dell'utente.

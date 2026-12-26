# HANDOFF

Stato operativo della fase in corso, non regole (regole: [COORDINATORE.md](COORDINATORE.md)). Formato fisso e limiti: vedi «Archivio» in fondo. Storico: [handoff/INDICE.md](handoff/INDICE.md).

## Testata
- **Coordinatore**: unico, `local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d` (dal 2026-11-27), worktree `great-spence-460804`. Obsidian: lo mantiene il coordinatore (utente 2026-11-28): `obsidian:esporta` dopo ogni merge e deploy.
- **Fase**: fix dei QA a giri (QA, fix, ricontrollo, deploy). **Branch di lavoro**: `lavoro/migliorie-6`.
- **Controlli** (utente 2026-12-06): a ogni unione giro mirato (solo testi: dati, guardie, testoIt/En, build); giro completo, QA e deploy una volta per gruppo di PR; fuori lista nel lotto dopo. Basse meccaniche verificate sul diff.
- **Revisioni**: in una sessione revisore separata (opus), mai subagenti nel coordinatore. Merge solo a zero rilievi; deploy autonomo a zero rilievi dopo il QA.

## Avanzamento
Progetto: **100%** delle fasi di [OBIETTIVI.md](OBIETTIVI.md). Regole Foundry non coperte (K16): 0. Ultimo deploy: becd2811d (2026-12-14, #744-#785, vedi Diario); prima cead6a986.

## Al lavoro
<!-- Tabella aggiornata a ogni passaggio (utente 2026-12-13): lo stato sopravvive alla compattazione. -->
Fisse: revisore `local_10c3c9af`, QA con login `local_eab7ee86` (5181 GM / 5182 giocatore; 5 personaggi «QA n264 …» da cancellare dopo il ricontrollo). Porte fisse: QA-PLAYBOOK.md.

| Lotto | Riserva | PR | Revisione | CI | Unita |
|---|---|---|---|---|---|
| Test 3a: strumenti del GM | `local_880db7f3` | `claude/test-zone-3a` | giro 5 | — | no |
| Test 3b: gesti della scheda | `local_cfad916c` | `claude/test-zone-3b` | giro 6 | — | no |

Unite dopo l'ultimo deploy, #786-#824: righe in [coda-chiusa-e-online.md](handoff/diario/coda-chiusa-e-online.md) e nel Diario. **#789: pubblicare le regole Firestore prima del deploy** (ok utente).

## Coda
<!-- Ordine fisso (utente 2026-12-15, «fare ordine»): si passa al punto dopo solo a punto chiuso. -->
Ambito: classi singole, al massimo con dedizioni. Si correggono i rilievi nell'ambito e le regressioni nostre sulle varianti (correzione minima). Il resto va in [seguiti-in-attesa.md](report/seguiti-in-attesa.md). Se un giro apre ancora casi nuovi, ci si ferma e si analizza.
1. Nightly verde dal 18/12 (#813): controllare la prima notturna programmata.
2. Contratti C1-C4 uniti ([contratti.md](certificazione/contratti.md)). Codex corregge i difetti dell'app trovati dai contratti, il resto lo fa Opus (utente 2026-12-23).
   - Gruppo 4 unito; i difetti preesistenti trovati per strada vanno in seguiti-in-attesa.md. Da verificare: scudo implemento rotto del Taumaturgo (`revisione-703`).
   - Ora: test per le zone che nessuno prova (ok utente 24/12; copertura-test.md §2).
   - Banco: misura su PG nuovi, Chierico e Guerriero.
   - Nomi: far riconoscere alla ricerca i nomi vecchi; «+1 poderosa» → «poderosa +1» come la wiki.
3. Giro completo, QA (nomi lunghi a 1440 e 375), deploy.
4. Dopo il pilota: [piano-oltre-pilota.md](certificazione/piano-oltre-pilota.md) (metodo deciso dall'utente il 2026-12-16: meccanismi e incastri, non voci), seguiti in attesa; dal 2026-12-20 i tre piani contro i bug.
5. Dal 2026-12-20 torna disponibile Gemini: oltre ai tre piani, fa da terzo revisore a contesto pulito (diff contro brief, mai chi ha scritto o verificato) sulle PR grosse, con gli script delle code.

## Decisioni da riportare all'utente
- Termini approvati dall'utente il 2026-11-23: Esalare Veleno, Interdizione del Protettore, Tiro Accidentale, Tossina della Coda, Retribuzione Divina, Strumento in uso.
- Bacchette (H8): Overcharge = «Sovraccarica», stato «Sovraccaricata», broken «Rotta», destroyed «Distrutta» (glossario).
- Termini approvati dall'utente il 2026-11-24: Incantesimo del Vaso, Ardere il Cielo, Lama Succhiasangue, 23 attivazioni delle armi (report fix-qa-i-iris.md).
- Decisi dal coordinatore: Conoscenza (Vulcani/Fiumi/Campi di Battaglia), Abilità di Conoscenza, suffissi «- Armatura/Arma…», nomi dei vasi da spells.it.json.
- Approvati dall'utente il 2026-11-26 (erano provvisori): «Volontà dei Venti», «Esplosione d'Aria», «Tuono Fragoroso»; tratti Concussiva, Contraccolpo, Vincolata, Ostacolante; «Traboccante»; «Legacy» inglese; «Fiala di Gelo».
- Approvati dall'utente il 2026-11-26/27 (lotto E1, tutti nel glossario): nomi delle eredità, interruttori dei background, Conoscenze, 20 terreni, «Bastone delle Terre dei Sogni», «Doppio Colpo Velenoso», Abisio, Mitral, «Scudo d'Acciaio (Rinforzo Moderato)»; «Vorpal» e «Firebrand» invariati.
- Approvati dall'utente il 2026-11-28: i nomi di proposte-nomi-fix.md (D1-D14), Striking «Colpo Potente», rune «(Mitico)», «Runa di Rinforzo (Minore)», Badlands «Terre desolate» ovunque, «Ammortizzatore Mentale», regole sul tipo base dell'arma.
- Approvati dall'utente il 2026-11-28 (piano #359): i 15 termini nuovi (8 Colpi delle forme, 7 nomi), rune col nome del catalogo, compagno di classe anche nella scheda Compagni.
- Armi Aristocratiche: la familiarità vale per il tipo d'arma scelto (manuale), non per la sola copia (D8 del coordinatore, superata il 2026-11-28); difetto K9E-07, fix in ondata.
- Famiglio con più fonti di incantesimi: conta la prima fonte non innata (#360); spirit-blessed messa in fondo alle specializzazioni, non per prima (decisioni coordinatore).
- Dedizione di classe presa a mano dopo il 2° (2026-12-17, coordinatore + advisor): vale la concessione al 2°, efficace dal 2°; la copia manuale resta, segnalata come doppione illegale. Prova: sulla base la dedizione mancava ai livelli 2-3. Il test vecchio va riscritto per intento (bug-banco-4).
- «Ripristina» su una bacchetta distrutta lascia segnato il sovraccarico del giorno: una bacchetta nuova si mette togliendo quella vecchia (decisione coordinatore).

## Diario
<!-- Una riga per evento, la più recente in alto, formato «AAAA-MM-GG hh:mm — testo» (max 300 caratteri). Oltre le 15 righe le più vecchie vanno in handoff/diario/<fase>.md. -->
- 2026-12-26 10:35 — Uniti (5bf341e57) incantesimi dei talenti e scudi, riposo, durate (Codex): zero rilievi, CI e banco verdi ([talenti](report/seguiti-g4-incantesimi-codex.md), [scudi](report/seguiti-g4-scheda-codex.md)).
- 2026-12-26 04:35 — Uniti (4670a35bc) tavolo del GM (Codex, 12 giri: iniziativa, «Svuota», Tesoro) e test 2a: zero rilievi, CI e banco verdi ([tavolo](report/difetti-z2a-tavolo-codex.md), [test](report/test-zone-2a.md)).
- 2026-12-26 03:00 — Uniti (61c479115) Bardo, cambio di classe, Guardiano, PF, cloud, stampa (Codex) e test 2b: tutto verde ([Bardo](report/difetti-z2-bardo-codex.md), [cloud](report/difetti-z2-cloud-codex.md), [stampa](report/difetti-z2-stampa-codex.md)).
- 2026-12-25 16:48 — Vendita divisa corretta (Codex) e primo gruppo di test (doni, vendita, rune) uniti (bbe985699): zero rilievi, CI e banco verdi ([vendita](report/vendita-divisa-codex.md), [test](report/test-zone-1.md)).
- 2026-12-25 12:10 — Gruppo 4, secondo lotto, unito: copie, archetipi, risorse, numeri; zero rilievi, banco 57 PG su 57 ([4d](report/difetti-4d-codex.md), [4e](report/difetti-4e-codex.md), [4f](report/difetti-4f-codex.md), [4g](report/difetti-4g1-codex.md)).
- 2026-12-24 16:50 — Difetti dell'app, gruppo 4, primo lotto (Codex) unito (b8d53ccb4): zero rilievi al nono controllo, CI e banco verdi ([difetti-4c-codex.md](report/difetti-4c-codex.md)). Cinetisti vecchi: grado degli innati corretto.
- 2026-12-24 04:50 — Maschera dell'oracolo unita (dfbda4b08): misure giudicate sugli oggetti dal 52,7% al 61,7%, PG a zero da 8 a 0; CI e banco verdi ([maschera-oracolo.md](report/maschera-oracolo.md)).
- 2026-12-24 02:58 — Copertura dei test misurata e unita (e3efb3484): righe 90,0%, rami 83,0%, 20 zone meno provate; zero rilievi aperti, CI verde ([copertura-test.md](report/copertura-test.md)).
- 2026-12-24 01:28 — Banco più veloce unito (c3daaa88d): 27 minuti invece di 47, stesse prove, CI e banco verdi ([banco-veloce.md](report/banco-veloce.md)).
- 2026-12-23 21:55 — Formule uniche e variante «Competenza senza livello» unite (b2d267c30): zero rilievi, CI e banco verdi ([formule-uniche.md](report/formule-uniche.md), [difetti-4a-codex.md](report/difetti-4a-codex.md)).
- 2026-12-23 18:40 — fast-check nei test unito: sequenze casuali su concessioni e risorse, ritrova i sei difetti noti; CI verde ([fast-check.md](report/fast-check.md)).
- 2026-12-23 17:35 — Difetti dell'app, gruppo 3 (Codex) unito (4bf6762fc): zero rilievi dopo tre correttivi, CI e banco verdi ([difetti-3-codex.md](report/difetti-3-codex.md)).
- 2026-12-23 17:05 — Nomi lotto 5 (oggetti) unito (fdbd6395e): 700 nomi e circa 2.700 testi, rilievi chiusi, CI e banco verdi ([nomi-lotto5.md](report/nomi-lotto5.md)). Le schede salvate ritrovano gli oggetti dal nome vecchio.
- 2026-12-23 14:20 — Uniti insieme (8b8f17025): difetti dell'app, gruppi 1 e 2 (Codex; il registro del banco scende a 34 voci), C4 PG equipaggiato (Opus), nomi lotto 4 ([nomi-lotto4.md](report/nomi-lotto4.md)). Zero rilievi, CI e banco verdi. Avviati gruppo 3, lotto 5, fast-check.
- 2026-12-23 10:00 — Nomi lotto 3b (tratti e termini) unito: 22 rilievi e 5 ritocchi chiusi, CI e banco verdi ([nomi-lotto3b.md](report/nomi-lotto3b.md)). Recuperati 385 report vecchi ([indice](report/archivio/recuperati/INDICE.md)), tolti rami e cartelle superati.

## Archivio
Regole per tenere il file snello (anche in [COORDINATORE.md](COORDINATORE.md) §8):
- Solo le sezioni sopra, in quest'ordine. Righe di testo al massimo 300 caratteri; file al massimo 10 KB.
- I dettagli (rilievi, file:riga, esiti dei test) stanno nei report `docs/report/<compito>.md`; qui solo una riga col rimando.
- Una sessione consegnata e unita esce da «Al lavoro» e diventa una riga di «Diario».
- «Diario» tiene le 15 righe più recenti; le altre si spostano, testo invariato, in fondo a `docs/handoff/diario/<fase>.md`.
- Alla chiusura della fase il file intero va in `docs/handoff/<AAAA-MM-GG>-<fase>.md` (più il diario), si aggiunge la riga in INDICE e si riparte da questo modello.

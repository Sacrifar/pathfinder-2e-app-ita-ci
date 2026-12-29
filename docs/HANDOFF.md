# HANDOFF

Stato operativo della fase in corso, non regole (regole: [COORDINATORE.md](COORDINATORE.md)). Formato fisso e limiti: vedi «Archivio» in fondo. Storico: [handoff/INDICE.md](handoff/INDICE.md).

## Testata
- **Coordinatore**: unico, `local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d` (dal 2026-11-27), worktree `great-spence-460804`. Obsidian: lo mantiene il coordinatore (utente 2026-11-28): `obsidian:esporta` dopo ogni merge e deploy.
- **Fase**: fix dei QA a giri (QA, fix, ricontrollo, deploy). **Branch di lavoro**: `lavoro/migliorie-6`.
- **Controlli** (utente 2026-12-06): a ogni unione giro mirato (solo testi: dati, guardie, testoIt/En, build); giro completo, QA e deploy una volta per gruppo di PR; fuori lista nel lotto dopo. Basse meccaniche verificate sul diff.
- **Revisioni**: in una sessione revisore separata (opus), mai subagenti nel coordinatore. Merge e deploy bloccati solo da gravi, medi e perdite di dati (utente 2026-12-29).

## Avanzamento
Progetto: **100%** delle fasi di [OBIETTIVI.md](OBIETTIVI.md). Regole Foundry non coperte (K16): 0. Ultimo deploy: 0131b899c (2026-12-27, vedi Diario); prima becd2811d.

## Al lavoro
<!-- Tabella aggiornata a ogni passaggio (utente 2026-12-13): lo stato sopravvive alla compattazione. -->
Fisse: revisore `local_10c3c9af`, QA con login `local_eab7ee86` (5181 GM / 5182 giocatore; 5 personaggi «QA n264 …» da cancellare dopo il ricontrollo). Porte fisse: QA-PLAYBOOK.md.

| Lotto | Riserva | PR | Revisione | CI | Unita |
|---|---|---|---|---|---|

Unite dopo l'ultimo deploy: da bc1f665c1 (vedi Diario). In corso: QA fisso 29 su 2d0e31f5f. Regole Firestore (#789) pubblicate il 2026-12-27 (ok utente).

## Coda
<!-- Ordine fisso (utente 2026-12-15, «fare ordine»): si passa al punto dopo solo a punto chiuso. -->
Ambito: classi singole, al massimo con dedizioni. Si correggono i rilievi nell'ambito e le regressioni nostre sulle varianti (correzione minima). Il resto va in [seguiti-in-attesa.md](report/seguiti-in-attesa.md). Se un giro apre ancora casi nuovi, ci si ferma e si analizza.
1. Chiuso: notturna programmata verde dal 23 al 26/12.
2. Contratti C1-C4 uniti ([contratti.md](certificazione/contratti.md)). Codex corregge i difetti dell'app, il resto lo fa Opus (utente 2026-12-23).
3. Chiuso il 2026-12-27: QA nel browser di Ladro e Bardo ([ricette](report/qa-28-ricette.md)), correzioni (B1131-B1298), QA fisso, deploy.
   - **Ora** (utente 2026-12-28): seguiti (B1299-B1574) e difetti del QA 29 corretti ([ricette](report/qa-29-ricette.md)); ora QA fisso e deploy.
   - Misura del banco: 6 difetti trovati su 33 (18%, soglia 50%). **Dopo il deploy, prima il banco** (utente 2026-12-28): controlli su tutti i dati senza PG, confronto di ciò che la scheda mostra, sequenze coi comandi veri.
   - Poi ripasso di Ladro e Bardo, misura con difetti diversi, infine Chierico e Guerriero, in pausa: `claude/{atteso,banco}-chierico-guerriero`.
4. Dopo il pilota: [piano-oltre-pilota.md](certificazione/piano-oltre-pilota.md) (metodo deciso dall'utente il 2026-12-16: meccanismi e incastri, non voci), seguiti in attesa; dal 2026-12-20 i tre piani contro i bug.
5. Dal 2026-12-20 torna disponibile Gemini: oltre ai tre piani, fa da terzo revisore a contesto pulito (diff contro brief, mai chi ha scritto o verificato) sulle PR grosse, con gli script delle code.

## Decisioni da riportare all'utente
- Termini approvati dall'utente il 2026-11-23: Esalare Veleno, Interdizione del Protettore, Tiro Accidentale, Tossina della Coda, Retribuzione Divina, Strumento in uso.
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
- 2026-12-29 06:40 — Uniti (2d0e31f5f) i difetti del QA 29 (Codex, B1575-B1622): CI e banco verdi ([aspetto](report/qa29-aspetto-codex.md), [regole](report/qa29-regole-codex.md), [dispositivi](report/qa29-dispositivi-codex.md)).
- 2026-12-28 19:40 — Uniti (ad79ed0fe) gli ultimi lotti dei seguiti (Codex, B1393-B1574): zero rilievi; CI e banco verdi ([due finestre](report/seguiti-l7-10-due-finestre-codex.md), [U1](report/seguiti-u1-codex.md), [U2](report/seguiti-u2-codex.md)).
- 2026-12-28 06:28 — Uniti (bc1f665c1) cinque lotti dei seguiti e gli strumenti (B1299-B1392): CI e banco verdi ([aspetto](report/seguiti-1-aspetto-codex.md), [tavolo](report/seguiti-2-tavolo-codex.md), [L1](report/seguiti-l1-numeri-codex.md), [L4](report/seguiti-l4-incantesimi-codex.md)).
- 2026-12-27 23:32 — **Deploy** 0131b899c (hosting): CI, banco, `qa:lingua-layout` (321 schermate), `qa:flussi` (16) verdi, QA fisso 40/40 ([A](report/qa-fisso-28-a.md), [B](report/qa-fisso-28-b.md), [C](report/qa-fisso-28-c.md)). Fuori lista nei seguiti.
- 2026-12-27 21:01 — Uniti (5d8947b41) i difetti del QA 28 (Codex, B1131-B1297): zero rilievi, CI e banco verdi, ricontrolli nel browser chiusi ([ultimi](report/difetti-qa28-f-codex.md), [ricette](report/qa-28-ricette.md)).
- 2026-12-27 04:45 — Uniti (88f0fb8ed) ricerca coi nomi vecchi, «Poderosa +1», testi del Ladro (Codex): CI e banco verdi, un rilievo basso nei seguiti ([nomi](report/nomi-ricerca.md), [Ladro](report/testi-racket-codex.md)). QA nel browser partito.
- 2026-12-27 00:27 — Uniti (aa41a7ff2) contenuti personalizzati (Codex, fino a B1072) e test 4a: zero rilievi, CI e banco verdi ([difetti](report/difetti-u4a-codex.md), [test](report/test-zone-4a.md)).
- 2026-12-26 19:08 — Uniti (c57793ace) zaino, contenitori, lotti e prezzi (Codex) e test 4b: zero rilievi, CI e banco verdi ([zaino](report/difetti-z4b-codex.md), [test](report/test-zone-4b.md)). Emulatore in CI.
- 2026-12-26 12:18 — Uniti (d4b44ceec) strumenti del GM e gesti della scheda (Codex) e test 3a, 3b: tutto verde ([GM](report/difetti-z3-gm-codex.md), [scheda](report/difetti-z3-scheda5-codex.md)).
- 2026-12-26 10:35 — Uniti (5bf341e57) incantesimi dei talenti e scudi, riposo, durate (Codex): zero rilievi, CI e banco verdi ([talenti](report/seguiti-g4-incantesimi-codex.md), [scudi](report/seguiti-g4-scheda-codex.md)).
- 2026-12-26 04:35 — Uniti (4670a35bc) tavolo del GM (Codex, 12 giri: iniziativa, «Svuota», Tesoro) e test 2a: zero rilievi, CI e banco verdi ([tavolo](report/difetti-z2a-tavolo-codex.md), [test](report/test-zone-2a.md)).
- 2026-12-26 03:00 — Uniti (61c479115) Bardo, cambio di classe, Guardiano, PF, cloud, stampa (Codex) e test 2b: tutto verde ([Bardo](report/difetti-z2-bardo-codex.md), [cloud](report/difetti-z2-cloud-codex.md), [stampa](report/difetti-z2-stampa-codex.md)).
- 2026-12-25 16:48 — Vendita divisa corretta (Codex) e primo gruppo di test (doni, vendita, rune) uniti (bbe985699): zero rilievi, CI e banco verdi ([vendita](report/vendita-divisa-codex.md), [test](report/test-zone-1.md)).
- 2026-12-25 12:10 — Gruppo 4, secondo lotto, unito: copie, archetipi, risorse, numeri; zero rilievi, banco 57 PG su 57 ([4d](report/difetti-4d-codex.md), [4e](report/difetti-4e-codex.md), [4f](report/difetti-4f-codex.md), [4g](report/difetti-4g1-codex.md)).
- 2026-12-24 16:50 — Difetti dell'app, gruppo 4, primo lotto (Codex) unito (b8d53ccb4): zero rilievi al nono controllo, CI e banco verdi ([difetti-4c-codex.md](report/difetti-4c-codex.md)). Cinetisti vecchi: grado degli innati corretto.

## Archivio
Regole per tenere il file snello (anche in [COORDINATORE.md](COORDINATORE.md) §8):
- Solo le sezioni sopra, in quest'ordine. Righe di testo al massimo 300 caratteri; file al massimo 10 KB.
- I dettagli (rilievi, file:riga, esiti dei test) stanno nei report `docs/report/<compito>.md`; qui solo una riga col rimando.
- Una sessione consegnata e unita esce da «Al lavoro» e diventa una riga di «Diario».
- «Diario» tiene le 15 righe più recenti; le altre si spostano, testo invariato, in fondo a `docs/handoff/diario/<fase>.md`.
- Alla chiusura della fase il file intero va in `docs/handoff/<AAAA-MM-GG>-<fase>.md` (più il diario), si aggiunge la riga in INDICE e si riparte da questo modello.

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
| Unite dopo il deploy: #786-#799 (#789: regole Firestore prima del deploy, ok utente) | varie | — | ok | verde | sì |
| Ripasso 794+795 | Codex A | #801 | ok (verifica 6; D1 ai seguiti) | verde | sì |
| Ripasso 796 | Codex C | #800 | ok (verifica 5) | verde | sì |
| L6 sessione | Codex C | #802 | ok (verifica finale 3/3; eccezioni da 40 a 16) | verde | sì |
| Bug del banco 2 | Codex D | #804 | ok (verifica 2) | verde | sì |
| Bug del banco 3 (Secret Speech, Pet, Quah Bond) | Codex D | #805 | ok (verifica 3: 10/10; fuori ambito nei seguiti) | verde | sì |
| L7 numeri | Codex A | #806 | ok (2 correttivi + ritocco; giro intero 55 verde; residui nei seguiti; 5 difetti app per causa → bug-banco-4) | verde | sì |
| L8 scelte e proprietà | Codex B | #807 | ok (correttivo 2 per causa, 64→17; ritocco; giro intero verde; residui nei seguiti) | verde | sì |
| L9 scheda | Codex C | #808 | ok (eccezioni 53; R6, R12 nei seguiti); 23 PG mancanti verdi. **Buco:** «apre e richiude» mai verde sui PG 0-31 (crash l9b prima dell'expect, ritocco2 dopo): lo copre il giro intero di bug-banco-4 | verde | sì |
| Avanzamento del giro intero (% leggibile, richiesta utente) | Codex C | #809 | ok (2 correttivi; verifica2 APPROVED, impronta valida) | verde | sì |
| Idee da Council negli script delle code (ok utente 2026-12-16) | coordinatore | — | fatte: codex-revisione.sh + esito.cjs (JSON validato, impronta, registro con ID stabili, revisioni senza app/plugin/hook/MCP, esiti fuori dallo SP), catena 3 su coda-c; prima prova reale ok sulla #809 | — | sì |
| Bug del banco 4 (21 cause di app da L7-L9) | Codex C | #810 | ok (15 correttivi; verifica10 Codex e 11 Claude a 0; impronta valida); giro intero 57 PG verde su 85e0ba015 (copre il buco di L9); rifiuti nei seguiti | verde | sì |

## Coda
<!-- Ordine fisso (utente 2026-12-15, «fare ordine»): si passa al punto dopo solo a punto chiuso. -->
Ambito: classi singole, al massimo con dedizioni. Si correggono i rilievi nell'ambito e le regressioni nostre sulle varianti (correzione minima). Il resto va in [seguiti-in-attesa.md](report/seguiti-in-attesa.md). Se un giro apre ancora casi nuovi, ci si ferma e si analizza.
1. Nightly verde dal 18/12 (#813): controllare la prima notturna programmata.
2. L10 (in coda C, worktree cert-l10), poi L11, L12 ([progetto-banco.md](certificazione/progetto-banco.md) §4); atteso-2.
3. Giro completo, QA, deploy.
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
- 2026-12-18 12:15 — #813 unita: nightly verde (2 run, seme del rosso e casuale). Hook B6 su Linux; timeout `fetch` = import dinamici pendenti a fine file (attesa in testSetup e prima di smontare). 3 correttivi, Codex e Claude a 0.
- 2026-12-18 09:35 — #812 unita: CI normale e nightly a lavori paralleli con lavoro finale di controllo. Stessa punta: 2093 file e 34.707 test superati (43 saltati) in entrambe; CI da ~26 a ~7 minuti. 2 correttivi, Codex verifica2 e Claude a 0.
- 2026-12-18 08:00 — #811 unita: giro intero del banco a matrice in CI (20 pacchetti, ~35 min). Equivalenza col PC, ripetibilità e difetto reintrodotto (rosso su rogue-07/08/33 come sul PC) superate; 3 correttivi + ritocco, Codex verifica4 e Claude a 0. Il giro intero non va più sul PC.
- 2026-12-18 05:40 — #810 unita: 21 cause di app da L7-L9, eccezioni 53→10, 15 correttivi (R35 sbagliava il banco: PC p. 29, ordine libero). Giro intero 57 PG verde, CI verde. Rifiuti R27, R23, N1 e note nei seguiti. Il clear delle 00:33 aveva ucciso catene e giro: ora lanciati staccati.
- 2026-12-17 08:10 — #809 unita: avanzamento del giro intero con `CERT_PROGRESSO` e `node scripts/progresso-banco.mjs`, 7 strati. È la prima PR con le revisioni nuove (JSON, impronta, registro). Trovate e tolte due catene doppie su coda-c: tutte le code ora sono sulla catena 3, con il lucchetto.
- 2026-12-17 06:20 — #808 (L9 scheda) unita: il giro mirato sui 23 PG mancanti (CERT_PARTI=55, parti 32-54) è verde, la CI pubblica è verde, i test mirati sono 417/417. Eccezioni 53. Nuova regola dell'utente: ogni giro lungo parte con una guardia (LEZIONI-AGENTI).
- 2026-12-14 — Deploy becd2811d (solo hosting): #744-#785, fix dei QA n264-n265 e degli audit. Giro completo, audit intero 66/66, CI integrata, LL 304, flussi 16 verdi; QA pre-deploy 7/8 (1 KO basso arrivato dopo il deploy, lotto css-1). Gemini senza quota: seconda revisione Codex.
- 2026-12-07 — Deploy cead6a986 (solo hosting): note di CA/TS senza parentesi esterne e CA/TS inglesi tradotte (#573). Giro completo verde dopo 2 attese aggiornate e K10 rilanciato da solo; ricontrollo QA 6/7 (Skarja nel lotto 4).
- 2026-12-07 — Deploy e4de468d2 (solo hosting): #565-#572 (note incantesimi, residui creature e UI, filtro di livello, unità metriche, PNG unici non ostili). QA n252 11/11 dopo i fix (riga PNG in attesa del login), giro completo verde.

## Archivio
Regole per tenere il file snello (anche in [COORDINATORE.md](COORDINATORE.md) §8):
- Solo le sezioni sopra, in quest'ordine. Righe di testo al massimo 300 caratteri; file al massimo 10 KB.
- I dettagli (rilievi, file:riga, esiti dei test) stanno nei report `docs/report/<compito>.md`; qui solo una riga col rimando.
- Una sessione consegnata e unita esce da «Al lavoro» e diventa una riga di «Diario».
- «Diario» tiene le 15 righe più recenti; le altre si spostano, testo invariato, in fondo a `docs/handoff/diario/<fase>.md`.
- Alla chiusura della fase il file intero va in `docs/handoff/<AAAA-MM-GG>-<fase>.md` (più il diario), si aggiunge la riga in INDICE e si riparte da questo modello.

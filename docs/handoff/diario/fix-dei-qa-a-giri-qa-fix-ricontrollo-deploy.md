# Diario — fix dei QA a giri (QA, fix, ricontrollo, deploy)

Righe spostate da docs/HANDOFF.md, dalla più vecchia alla più recente.

- 2026-12-21 18:10 — #823 unita: oracolo degli oggetti (penalità d'armatura, rune, tratti; Fortification +1 e Shadow da AoN). 3 correttivi, Claude a 0, Codex 2 bassi nei seguiti, CI verde. Registro: fonte «banco», B829-B870. Avviato lotto rilievi L2 (25 aperti dal 15/12).
- 2026-12-22 02:15 — #824 unita: 14 rilievi L2 corretti, 5 correttivi, CI e banco verdi. Restano R18 (Codex, media) e V5-1 (bassa) nei seguiti. Al via il confronto Opus 5.6 / Codex sul secondo lotto (richiesta utente): si valuta con l'utente prima di unire.
- 2026-12-23 08:00 — Ordini dell'utente: niente più doppio Opus/Codex; il coordinatore non fa mai correzioni, nemmeno minime (COORDINATORE.md §2).
- 2026-12-23 08:15 — C2 unito (109f2d9d7, Opus): apertura, copie a mano, annullare su un PG speso. Verifica a 0 rilievi, CI e banco verdi, prove nascoste 19/19. Prima, lo stesso giorno, uniti C1, C3 e i nomi del lotto 3a.
- 2026-12-23 10:00 — Nomi lotto 3b (tratti e termini) unito: 22 rilievi e 5 ritocchi chiusi, CI e banco verdi ([nomi-lotto3b.md](report/nomi-lotto3b.md)). Recuperati 385 report vecchi ([indice](report/archivio/recuperati/INDICE.md)), tolti rami e cartelle superati.
- 2026-12-23 14:20 — Uniti insieme (8b8f17025): difetti dell'app, gruppi 1 e 2 (Codex; il registro del banco scende a 34 voci), C4 PG equipaggiato (Opus), nomi lotto 4 ([nomi-lotto4.md](report/nomi-lotto4.md)). Zero rilievi, CI e banco verdi. Avviati gruppo 3, lotto 5, fast-check.
- 2026-12-23 17:05 — Nomi lotto 5 (oggetti) unito (fdbd6395e): 700 nomi e circa 2.700 testi, rilievi chiusi, CI e banco verdi ([nomi-lotto5.md](report/nomi-lotto5.md)). Le schede salvate ritrovano gli oggetti dal nome vecchio.
- 2026-12-23 17:35 — Difetti dell'app, gruppo 3 (Codex) unito (4bf6762fc): zero rilievi dopo tre correttivi, CI e banco verdi ([difetti-3-codex.md](report/difetti-3-codex.md)).
- 2026-12-23 18:40 — fast-check nei test unito: sequenze casuali su concessioni e risorse, ritrova i sei difetti noti; CI verde ([fast-check.md](report/fast-check.md)).
- 2026-12-23 21:55 — Formule uniche e variante «Competenza senza livello» unite (b2d267c30): zero rilievi, CI e banco verdi ([formule-uniche.md](report/formule-uniche.md), [difetti-4a-codex.md](report/difetti-4a-codex.md)).
- 2026-12-24 01:28 — Banco più veloce unito (c3daaa88d): 27 minuti invece di 47, stesse prove, CI e banco verdi ([banco-veloce.md](report/banco-veloce.md)).
- 2026-12-24 02:58 — Copertura dei test misurata e unita (e3efb3484): righe 90,0%, rami 83,0%, 20 zone meno provate; zero rilievi aperti, CI verde ([copertura-test.md](report/copertura-test.md)).
- 2026-12-24 04:50 — Maschera dell'oracolo unita (dfbda4b08): misure giudicate sugli oggetti dal 52,7% al 61,7%, PG a zero da 8 a 0; CI e banco verdi ([maschera-oracolo.md](report/maschera-oracolo.md)).
- 2026-12-24 16:50 — Difetti dell'app, gruppo 4, primo lotto (Codex) unito (b8d53ccb4): zero rilievi al nono controllo, CI e banco verdi ([difetti-4c-codex.md](report/difetti-4c-codex.md)). Cinetisti vecchi: grado degli innati corretto.
- 2026-12-25 12:10 — Gruppo 4, secondo lotto, unito: copie, archetipi, risorse, numeri; zero rilievi, banco 57 PG su 57 ([4d](report/difetti-4d-codex.md), [4e](report/difetti-4e-codex.md), [4f](report/difetti-4f-codex.md), [4g](report/difetti-4g1-codex.md)).
- 2026-12-25 16:48 — Vendita divisa corretta (Codex) e primo gruppo di test (doni, vendita, rune) uniti (bbe985699): zero rilievi, CI e banco verdi ([vendita](report/vendita-divisa-codex.md), [test](report/test-zone-1.md)).
- 2026-12-26 03:00 — Uniti (61c479115) Bardo, cambio di classe, Guardiano, PF, cloud, stampa (Codex) e test 2b: tutto verde ([Bardo](report/difetti-z2-bardo-codex.md), [cloud](report/difetti-z2-cloud-codex.md), [stampa](report/difetti-z2-stampa-codex.md)).
- 2026-12-26 04:35 — Uniti (4670a35bc) tavolo del GM (Codex, 12 giri: iniziativa, «Svuota», Tesoro) e test 2a: zero rilievi, CI e banco verdi ([tavolo](report/difetti-z2a-tavolo-codex.md), [test](report/test-zone-2a.md)).
- 2026-12-26 10:35 — Uniti (5bf341e57) incantesimi dei talenti e scudi, riposo, durate (Codex): zero rilievi, CI e banco verdi ([talenti](report/seguiti-g4-incantesimi-codex.md), [scudi](report/seguiti-g4-scheda-codex.md)).
- 2026-12-26 12:18 — Uniti (d4b44ceec) strumenti del GM e gesti della scheda (Codex) e test 3a, 3b: tutto verde ([GM](report/difetti-z3-gm-codex.md), [scheda](report/difetti-z3-scheda5-codex.md)).
- 2026-12-26 19:08 — Uniti (c57793ace) zaino, contenitori, lotti e prezzi (Codex) e test 4b: zero rilievi, CI e banco verdi ([zaino](report/difetti-z4b-codex.md), [test](report/test-zone-4b.md)). Emulatore in CI.
- 2026-12-27 00:27 — Uniti (aa41a7ff2) contenuti personalizzati (Codex, fino a B1072) e test 4a: zero rilievi, CI e banco verdi ([difetti](report/difetti-u4a-codex.md), [test](report/test-zone-4a.md)).

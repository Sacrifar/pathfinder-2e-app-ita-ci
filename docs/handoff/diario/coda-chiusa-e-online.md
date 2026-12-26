# Diario — coda chiusa e online

Righe spostate da docs/HANDOFF.md, dalla più vecchia alla più recente.

- 2026-11-23 — Avviato il giro I (5 lotti dai seguiti dei report H). HANDOFF riscritto: il precedente è in `git show bd8ba26dc:docs/HANDOFF.md`.
- 2026-11-24 — DELEGA.md: checklist 13 (estensione ad altri oggetti, una riga per oggetto) e 14 (test di tutta l'area); mappa: durate degli interruttori delle armi.
- 2026-11-24 — Deploy #223: giro I completo (#200-#222): lotti I1-I5, correzioni dei QA I-1…I-5 (Iris e ~20 armi con interruttore, persistenti in IT nel loader, «Effetto:» in IT, vasi, compagni), timer di Esc. QA I-5 a zero rilievi.
- 2026-11-24 — Deploy #225: lotto J1 (#224), 129 nomi di effetti tradotti da una mappa unica (src/data/effectNamesIt.ts); resta solo Azarim (nome proprio). Nomi approvati dall'utente; elenco in docs/report/lotto-j1-proposte.md.
- 2026-11-24 — Deploy #233: giro K, debiti D1-D11 (K1 danno del Colpo, K2 regole e tipo dei bonus, K3 tiri in sessione, K4 codice morto), #231 choices non array, #232 nomi inglesi nelle descrizioni (90). QA con login senza difetti.
- 2026-11-24 — Deploy #243: giro L (L1 bestiario e persistenti, L2 guardia delle traduzioni, #239 testi e prerequisiti, #240 danni senza tipo ripetuto e istanze multiple, proposte L3). QA L-3 pulito. Prossimo: lotto L3 (termini all'utente).
- 2026-11-24 — Deploy #246: lotto L3 (#244): 47 tratti di oggetti (termini approvati dall'utente, glossario), prerequisiti 490 → 317 testi in inglese con regole di frase, Fonte Curativa/Dannosa riallineate. QA L3 pulito.
- 2026-11-24 — Deploy #249: lotto L4 (#247): prerequisiti 317 → 259 in inglese con i termini approvati dall'utente (Vocazione, Prova dei Cavalieri Infernali, cause Remaster, «<animale> mannaro»…), Chela dello scorpione. QA L4 pulito.
- 2026-11-24 — Pulizia: worktree sf2 tolti, memoria riordinata, strumenti #250 (featLevelGate, hook W6/W7, scansione fixture archetipo, checklist effetti). R1 #251 (Claws of the Dragon Remaster, bacchette dal testo, Esplosione dell'Armatura Cromatica), R2 #252 (danni +N, ternary), fix QA #256.
- 2026-11-25 — Seguiti R3: #253 tiri in attesa salvati per scheda e reinviati dopo il ricaricamento (una volta, stessa sessione e uid, scadenza 5 min); #254 regole K16 14 → 4 fonti (Energy Emanation, Elemental Wrath, On Borrowed Time, Artokus). QA R3 pulito (#259).
- 2026-11-25 — #260: persistente e schizzo propri di ogni bomba come tiri a parte (Artokus come persistente alternativo 1d4+N). QA bombe pulito (#262); schizzo della carta = oggetto, riquadro Alchimista = fiala versatile (voluto).
- 2026-11-25 — R4: #265 Stonestrike Stance (non esclusiva), Stonebane, Gird Champion (+1d6 e competenza semplice); #264 Dokkaebi Fire, testo dello schizzo, righe innate distinte. K16 non coperte: 1 (Secrets of Steel). QA R4 pulito (#266).
- 2026-11-25 — R5 #269 Bespell Strikes / Secrets of Steel (K16 non coperte: 0), R6 #268 etichette «A o B» / «A e B», #272 tipo nel registro dei tiri. QA #271 e #274 puliti.
- 2026-11-25 — Testi: T1 #270 (23 spellheart), T2 #273 (prerequisiti: restano 5 nomi propri), T3 #276 «incantesimo di focalizzazione» ovunque, #279 Focalizzazione del Dominio/del Confluire. QA #277. Censimento #278, proposte N1 #281 (222 nomi approvati).
- 2026-11-26 — Nomi e descrizioni: N2 #284 (425 nomi approvati), D1 #283 (218 descrizioni), D2 #285 (327 privilegi), strumento QA #280, correzioni #287-#291; QA #286 e #290 puliti. Nomi notturni in memoria per l'utente.
- 2026-11-26 — Deploy #311: fix /test GM (#297, #301 cloud stats e tracker, #303 sessione chiusa, #305/#307 righe basse 768-1440, #309 riquadro PF sovrapposto a 375) e telefono (#298, #300 dialogo PF). QA #299-#310, ultimo pulito.
- 2026-11-26 — Deploy #314: #312 danni persistenti per tipo, «sonoro», «da vitalità», «da vuoto» (28 testi), Jotun, guardie distanze in metri e parole incollate; termini provvisori approvati dall'utente. QA #313 pulito.
- 2026-11-27 — Lotto E1 unito, non online: #315 357/357 eredità in IT, fix dei QA #317 #319 #321 #323 #325 #327 #329 (scelte, background, armi impugnate, spunte, rune, monete). QA #316-#328: 7 giri, ognuno con difetti preesistenti fuori lista.
- 2026-11-27 — Deploy #336: lotto E1 e fix dei QA 8-9 (#331 scudi e testi, #332 Inventore per instanceId e blocco statistiche, #333 Mutaforma e sedie, #335 tipo personalizzato in carta). Bug B732-B740. Fuori lista preesistenti rimandati agli audit (utente).
- 2026-11-28 — #358 audit estesi ai 12 gruppi del confronto: revisione 0 rilievi, controlli completi, qa:lingua-layout (296, 0 nuove) e qa:flussi (16) verdi. Vault 612 file, 0 avvisi.
- 2026-11-29 — Ondata 1 giro 1 unito, non online: #360 famiglio, #361 tabelle, #363 stirpe (concessioni da privilegio, k16ConcessioniPossessori), #362 scelte. Revisioni 0 rilievi; controlli completi, AUDIT_FULL, qa:lingua-layout e qa:flussi verdi. Vault 582 file, 0 avvisi.
- 2026-11-29 — Ondata 1 giro 2 unito, non online: #364 flussi, #365 background (BE-08 voluta), #366 forme (Element Embodied su Impossible Magic). Revisioni 0 rilievi; controlli, AUDIT_FULL e due QA verdi, 6 voci di flussi-noti tolte. Vault 551 file, 0 avvisi.
- 2026-11-29 — Ondata 1 giro 3 unito, non online: #367 stirpe (Unusual Anatomy su tutti i TS), #368 Colpi d'eredità (Talon «Sperone», pugno sostituito), #369 scelte (Makari divino). Termini utente: «Privo di mente», «Radiazioni». Controlli, AUDIT_FULL e QA verdi.
- 2026-11-29 — Ondata 1 giro 4 unito, non online: #370 concessioni doppie (copia a mano sopra il livello non blocca l'origine, avviso, effetti una volta; raffina la decisione M). Controlli, AUDIT_FULL e QA verdi.
- 2026-11-29 — Ondata 1 completa, non online: #376 azioni e Beastkin, #373 avviso al 1° (classe e origine). Controlli, AUDIT_FULL e QA verdi; flussi senza voci aperte. Termine utente «Forma ibrida (Bestiale)».
- 2026-11-29 — Coda chiusa: «persistent, fire» in EN ora tracciato dall'audit testoItEn (persistente-virgola, lotto 2O); report /test 2026-11-26 chiuso (#311, principiante e pathbuilder lasciati per decisione utente).
- 2026-11-29 — Coda chiusa: il confronto tra nuovi audit e bug di QA8/QA9 è fatto (#350, confronto-audit-bug.md).
- 2026-11-30 — Ondata 2 giri 1-2 uniti (#371-#383), #385 pulsanti famiglio, #386 k16 diviso (audit ~22 min), #384 misura dei test.
- 2026-11-30 — Ondata 2 giro 3 unito: #387-#391 (2F, 2H, 2O, 2J, QA in parallelo). Controlli verdi.
- 2026-11-30 — Ondata 2 giro 4 unito (head 4d5cb6cf3): #392 2P, #393 2N, #394 2S (Student of Archery: solo l'arma scelta). Pierce Veil → «Trafiggere il Velo» (utente). LL abbassato 315→290. Controlli completi e QA --solo verdi.
- 2026-11-30 — 2K unito (#395, head 9b4e5348b): «stato», Runa di Rinforzo (Minore), sigle FOR/DES…, «Focalizzazione» (7 nomi approvati). LL 290→284. Controlli completi e QA --solo verdi.
- 2026-12-01 — Giro 5 unito: #396 2Q tipi di danno (precisione tenuta, Sacro/Empio tratti), #397 2L («PE», virgola, metri, icone). LL 284→261. Controlli completi e QA --solo verdi.
- 2026-12-01 — 2R (#398), 2T rune (#399) uniti.
- 2026-11-29 — Deploy #379: ondata 1 dei fix (#360-#378). QA con login #377 (78 righe, 3 basse corrette in #378, secondo giro pulito), AUDIT_FULL e due QA verdi; regole Firestore invariate. Vault 527 file.
- 2026-11-29 — Ondata 1 giri 1-5 uniti (#360-#376), dettagli per giro in handoff/diario/coda-chiusa-e-online.md.
- 2026-12-01 — Ondata 2 giri 1-6 uniti (#371-#401), dettagli per giro in handoff/diario/coda-chiusa-e-online.md.
- 2026-12-01 — Deploy #403: ondata 2 (#371-#402). AUDIT_FULL, QA interi verdi; QA con login 121 righe, 5 difetti corretti in #401, secondo giro OK. Regole Firestore invariate. LL 250. 51 schede QAO2 cancellate (utente).
- 2026-12-01 — Ondata 3 giro 1 unito (#404-#411): bersagli GM/giocatore, Punti Eroe più grandi, testo misto, aure accese, Hellknight, mazzo dei critici. LL 250→12. Controlli e QA interi verdi.
- 2026-12-01 23:45 — Ondata 3 giro 2 unito (#412, #414-#419 + fix Tempt Fate, test compagno di classe con provider dei dadi): controlli completi, testoIt completo, LL (12→8) e flussi verdi.
- 2026-12-02 00:50 — Creature L0b (#420) unita: testi a richiesta, chunk .it fuori dal precache (verificato su dist/sw.js). Controlli completi, LL (8) e flussi verdi.
- 2026-12-02 04:30 — Uniti creature N1 (#421), D1 (#424), FL-A (#422), FL-B (#423): controlli completi, testoIt completo, LL (8) e flussi verdi.
- 2026-12-02 07:10 — Uniti V02-c (#425), seguiti #426 e #427 (nomi notturni con proposta consigliata, report seguiti-testi.md): controlli completi, LL (8) e flussi verdi.
- 2026-12-02 09:10 — Unita 3D-eccezioni (#428), ondata 3 completa: controlli completi, AUDIT_FULL (65/65), LL (8, 296 schermate) e flussi (17) verdi. Push 5a39b27dd, vault 210 file, 0 avvisi.
- 2026-12-03 00:05 — Uniti i fix del QA giro 2 (#444-#449) e del giro (#450, #451): controlli completi, AUDIT_FULL (65/65 dopo #451), testo, LL (8) e flussi (17) verdi. Push 4092fc813, vault 0 avvisi.
- 2026-12-03 07:30 — Deploy #463 (ondata 3): fix QA giri 2-3 e casi mai coperti (#444-#462), AUDIT_FULL, LL, flussi e QA con login a zero DIF/NP. Solo hosting, bundle index-DGROXeTs.js. Dati di prova cloud cancellati (ok utente).
- 2026-12-03 — Uniti N2 (#460), N4 (#461), #464 (5 fuori lista), N3 (#465): giro AUDIT_FULL verde dopo 252c5e7e1 (scansione N4 nella suite isolata per memoria, 2 test aggiornati); colpo di FL interrotto sotto carico, verde da solo. Push, vault 0 avvisi.
- 2026-12-03 — Deploy 6e5d4f77c (solo hosting): QA con login n234 31/31, 2 basse corrette, secondo giro 0 DIF/0 NP. main = lavoro/migliorie-6, repo radice allineato.
- 2026-12-03 — Unita creature T1 (#466, 100 creature MC −1…3, 139 voci): giro AUDIT_FULL, testo, LL (296, 0 voci) e flussi (17) verdi.
- 2026-12-03 — Deploy 07dcce6b8 (solo hosting): creature T1; QA con login n235 6/6, 0 DIF/0 NP (login 5181/5182 scaduti, ricette senza login). main e repo radice allineati.
- 2026-12-04 — Deploy 494c1cf5e (solo hosting): creature T2 (#467, 119 creature Jinkin…Pipefox, shade coi nomi MC2, Ciotola sulla Testa, Sferzata). Revisione 0/0/2 corrette, giro AUDIT_FULL e QA n236 11/11 verdi.
- 2026-12-04 — Deploy 6073353ed (solo hosting): creature T3 (#468, 145 voci, Ratto di Cenere) e fix-fl-creature (#469, maiuscole delle condizioni, danno base prima). Giro AUDIT_FULL e QA n237 14/14, 0 DIF/0 NP.
- 2026-12-04 — Deploy 37c9fdef5 (solo hosting): creature T4 (#470, 179 voci, 10 nomi approvati dall'utente), Vincolato all'Anima, Seguire Tracce. Revisione 0/1/1 corrette, giro AUDIT_FULL e QA n238 14/14 verdi.
- 2026-12-04 — Deploy fb350b5dc (solo hosting): creature T5-T15 (#474, #472, #475, #473, #477; Monster Core completi), fix-fl-t04 (#471), controbilanciare (#476). Giro AUDIT_FULL verde, QA n239 70/70 (fuori lista bassi in fix-fl-t05-t15).
- 2026-12-05 — Deploy 0861f28af (solo hosting): uniformazioni A/B/C (#523, #524, #526), incantesimi legacy → remaster nelle creature (#525), Evoca Immondo (#522). Giro AUDIT_FULL verde, QA n244 50/50 (6 fuori lista bassi in fix-qa-n244).
- 2026-12-05 — Deploy 2017b25ff e 331b862d8 (solo hosting): fix-qa-n244 (#527) e fix-qa-n245 (#528). Giri verdi, QA n245 8/8 e n246 7/7.
- 2026-12-06 — Deploy 97fbd55cf e 11b8e3aad (solo hosting): fix-qa-n246 (#529) e n247 (#530). Giri verdi, QA n247 8/8 e n248 7/7.
- 2026-12-06 — Deploy 6fd051d59 (solo hosting): testi e descrizioni delle creature, QA n249 13/13.
- 2026-12-06 — Deploy a3e7e1ba3 (solo hosting): fuori lista n249 (#562) e campo PNG del GM, verde nell'iniziativa (#563, #564). QA n250-n251 6/6, giro completo verde.
- 2026-12-07 — Deploy e4de468d2 (solo hosting): #565-#572 (note incantesimi, residui creature e UI, filtro di livello, unità metriche, PNG unici non ostili). QA n252 11/11 dopo i fix (riga PNG in attesa del login), giro completo verde.
- 2026-12-07 — Deploy cead6a986 (solo hosting): note di CA/TS senza parentesi esterne e CA/TS inglesi tradotte (#573). Giro completo verde dopo 2 attese aggiornate e K10 rilanciato da solo; ricontrollo QA 6/7 (Skarja nel lotto 4).
- 2026-12-17 06:20 — #808 (L9 scheda) unita: il giro mirato sui 23 PG mancanti (CERT_PARTI=55, parti 32-54) è verde, la CI pubblica è verde, i test mirati sono 417/417. Eccezioni 53. Nuova regola dell'utente: ogni giro lungo parte con una guardia (LEZIONI-AGENTI).
- 2026-12-14 — Deploy becd2811d (solo hosting): #744-#785, fix dei QA n264-n265 e degli audit. Giro completo, audit intero 66/66, CI integrata, LL 304, flussi 16 verdi; QA pre-deploy 7/8 (1 KO basso arrivato dopo il deploy, lotto css-1). Gemini senza quota: seconda revisione Codex.
- 2026-12-17 08:10 — #809 unita: avanzamento del giro intero con `CERT_PROGRESSO` e `node scripts/progresso-banco.mjs`, 7 strati. È la prima PR con le revisioni nuove (JSON, impronta, registro). Trovate e tolte due catene doppie su coda-c: tutte le code ora sono sulla catena 3, con il lucchetto.
- 2026-12-18 05:40 — #810 unita: 21 cause di app da L7-L9, eccezioni 53→10, 15 correttivi (R35 sbagliava il banco: PC p. 29, ordine libero). Giro intero 57 PG verde, CI verde. Rifiuti R27, R23, N1 e note nei seguiti. Il clear delle 00:33 aveva ucciso catene e giro: ora lanciati staccati.
- 2026-12-18 08:00 — #811 unita: giro intero del banco a matrice in CI (20 pacchetti, ~35 min). Equivalenza col PC, ripetibilità e difetto reintrodotto (rosso su rogue-07/08/33 come sul PC) superate; 3 correttivi + ritocco, Codex verifica4 e Claude a 0. Il giro intero non va più sul PC.
- 2026-12-18 09:35 — #812 unita: CI normale e nightly a lavori paralleli con lavoro finale di controllo. Stessa punta: 2093 file e 34.707 test superati (43 saltati) in entrambe; CI da ~26 a ~7 minuti. 2 correttivi, Codex verifica2 e Claude a 0.
- 2026-12-18 12:15 — #813 unita: nightly verde (2 run, seme del rosso e casuale). Hook B6 su Linux; timeout `fetch` = import dinamici pendenti a fine file (attesa in testSetup e prima di smontare). 3 correttivi, Codex e Claude a 0.
- 2026-12-18 17:10 — #814 unita (L10): strato salvataggio, copione e confronto col browser. 4 correttivi, Codex verifica3 e Claude a 0; CI verde, giro banco 8 strati 57/57 verde.
- 2026-12-19 00:10 — #815 unita (L11): job del browser a 10 parti nel giro, regola delle fughe, documenti. 3 correttivi (il 3° sul copione: attesa dei pulsanti degli aumenti alla riapertura), Codex verifica3 e Claude a 0; CI verde, giro banco 9 strati 57/57 verde.
- 2026-12-19 01:10 — L12 congelato (4e6d4088f, `claude/cert-prova`): passata del registro rivista, A 58 tutti + N 141 a campione di 40 (seme 20261219, costo ~45 min di banco per patch); ruoli in prova-metodo.md §1. Prossimo: banco verde sulla punta, patch a lotti.
- 2026-12-19 22:20 — #816 unita (B828, anticipato dall'utente durante L12): abilità divina già addestrata → posto sostitutivo. 2 correttivi, revisioni a 0, CI verde ([fix-b828.md](../../report/fix-b828.md)).
- 2026-12-20 06:35 — #817 unita (richiesta utente): nuova scheda da telefono predefinita (classica nel menu), inventario richiudibile, Impulsi del Cinetista in Colpi con memoria delle Esplosioni. 4 correttivi, revisioni a 0, CI verde ([telefono-nuova.md](../../report/telefono-nuova.md)).
- 2026-12-20 12:40 — #820 unita: 14 termini inglesi nei testi IT trovati dal controllo nuovo del banco (#818), 0 falsi positivi. 2 correttivi, Codex verifica2 APPROVATO, CI verde ([testi-it-banco.md](../../report/testi-it-banco.md)). In corso: #818 (banco-buchi, giro banco), #819 (oracolo).
- 2026-12-20 12:50 — #819 unita (idea utente): oracolo indipendente delle regole (`src/certificazione/oracolo/`), confronto con l'app spento nel giro. 3 correttivi, Claude a 0, residui Codex nei seguiti; 1 differenza da decidere ([atteso-calcolato.md](../../report/atteso-calcolato.md)).

- 2026-12-20 14:05 — #818 unita: chiusi i due buchi del banco (situazioni sui tiri, testi IT della scheda). 4 correttivi, rilievi residui nei seguiti. Banco su #818+#819+#820 verde (run 50624385940). Dopo: tre-regole (Codex), oracolo nel giro, contratti.
- 2026-12-21 00:20 — #821 unita: Maldestro sui danni con Des, Infiacchito con l'accurata, cerbottana e danni fissi; extra sulle bombe = danno del Colpo (PC). 5 correttivi, Codex APPROVED, Claude a 1 cosmetica, CI e banco verdi; residui nei seguiti ([tre-regole.md](../../report/tre-regole.md)).
- 2026-12-21 01:00 — Memoria del coordinatore pulita (124 → 29 file): nomi nel glossario, design in [DECISIONI-UTENTE.md](../../DECISIONI-UTENTE.md), processo in COORDINATORE.md §9.
- 2026-12-21 02:55 — #822 unita (richiesta utente): testata del telefono che si compatta scorrendo (589 → 689 px per leggere), inventario con Valuta e Riordina in una riga; mappa CSS aggiornata. 1 correttivo, Claude a 0, CI verde, misure ricontrollate nel browser.
- 2026-12-21 18:00 — Dato a parte L12 sul banco di oggi: 4 rossi pertinenti su 24 (tutti da #818), A stimata 36%; contratti progettati con punto di controllo, QA browser nel metodo, poi Chierico e Guerriero ([contratti.md](../../certificazione/contratti.md)).

## Righe di «Al lavoro» già unite (spostate da HANDOFF il 2026-12-23, testo invariato)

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

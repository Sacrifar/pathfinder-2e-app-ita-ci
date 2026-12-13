# HANDOFF

Stato operativo della fase in corso, non regole (regole: [COORDINATORE.md](COORDINATORE.md)). Formato fisso e limiti: vedi «Archivio» in fondo. Storico: [handoff/INDICE.md](handoff/INDICE.md).

## Testata
- **Coordinatore**: unico, `local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d` (dal 2026-11-27), worktree `great-spence-460804`. Obsidian: lo mantiene il coordinatore (utente 2026-11-28): `obsidian:esporta` dopo ogni merge e deploy.
- **Fase**: fix dei QA a giri (QA, fix, ricontrollo, deploy). **Branch di lavoro**: `lavoro/migliorie-6`.
- **Controlli** (utente 2026-12-06): a ogni unione giro mirato (solo testi: dati, guardie, testoIt/En, build); giro completo, QA e deploy una volta per gruppo di PR; fuori lista nel lotto dopo. Basse meccaniche verificate sul diff.
- **Revisioni**: in una sessione revisore separata (opus), mai subagenti nel coordinatore. Merge solo a zero rilievi; deploy autonomo a zero rilievi dopo il QA.

## Avanzamento
Progetto: **100%** delle fasi di [OBIETTIVI.md](OBIETTIVI.md). Regole Foundry non coperte (K16): 0. Ultimo deploy: cead6a986 (2026-12-07, #573, vedi Diario); prima e4de468d2.

## Al lavoro
<!-- Tabella aggiornata a ogni passaggio (utente 2026-12-13): lo stato sopravvive alla compattazione. -->
Fisse: revisore `local_10c3c9af`, QA con login `local_eab7ee86` (5181 GM / 5182 giocatore; 5 personaggi «QA n264 …» da cancellare dopo il ricontrollo). Porte fisse: QA-PLAYBOOK.md.
Giro: fix del QA n264 (96/98 OK), base 83dc09f3f. Poi: CI completa del ramo, QA di ricontrollo diviso, chiusura (giro completo, deploy, main, obsidian).

| Lotto | Riserva | PR | Revisione | CI | Unita |
|---|---|---|---|---|---|
| Inventore e rune | S `local_089a417d` | #747 | in corso (33cff9f4a) | — | — |
| Testi | T `local_1ebc15d4` | #746 | ok (d2202d00f) | in corso | — |
| Mutageni | U `local_e73f426e` | #745 | ok | verde | 39c8947fd |
| Taumaturgo | V `local_2f20ea24` | #748 | M1 Duchy Defender in correzione | — | — |
| Sessione | W `local_e10cb8af` | #744 | ok | verde | 551a3825f |
| Servitori (a, b) | W | #749, dopo #744 | ok | rossa (carte spirituali inerti): in correzione | — |
| Buff ai servitori (c) | U | dopo #749 | — | — | — |

## Coda
- Dopo #746: lotto di ~282 condizioni col nome inglese (rollAtomEnglish.known.ts).
- Dopo #747: Tremolante con testo IT/EN diverso (EN senza abbaglio sul critico); nomi dei gruppi d'arma nell'oggetto Straziante diversi da quelli dell'app.
- Seguiti fino al 2026-12-07, da verificare: incantesimi minuscoli in equipment.it.json e flag di «Talenti concessi» (residui-ui-2.md); altezza delle finestre di classe; Special Rules del mazzo; nomi inglesi nel danno; errori di tipo in src/audit.
- In EN Sfoglia mostra i tratti come slug grezzi («entrench-ranged»): da decidere (prerequisiti a 5 voluti dopo T2, Occhio Onniveggente tradotto in R2).
- Seguiti QA8-9 chiusi (#540, seguiti-qa8-9.md); il tipo dell'arma personalizzato resta ignorato dalle regole (voluto; proposta nel report se l'utente la vuole).
- Seguiti E1 (C12/C13 nel lotto da fare): «Colpitore» → «Colpo Potente»; rune «Colpo Potente (Mitico)», «+4»; basi delle rune di proprietà diverse dal catalogo; armi salvano il nome composto nella lingua dell'interfaccia.
- Seguiti E1: 105 note delle armi da scrivere (weaponNotes.test.ts a cricchetto); 55 righe del pannello in inglese (situationalRowNames.test.ts, elenco d'attesa); Child of Notoriety dà sempre Genealogy Lore; 9 talenti con righe «solo se» a scelta non fatta.
- Seguiti E1: talento non ripetibile già posseduto dato dal background (avviso nel piano); Incantesimi del Qi esauriti ancora offerti; docs/audit/archetype-testmatrix.md indietro (l'audit lo rigenera); SpellsPanel.innateSummon timeout di resolveId sotto carico (2 volte).
- Revisione #361: descrizione di Grievous in weaponRunes.ts (~r.350) è pre-Remaster («persistent bleed…»), nel GM Core dà un beneficio alla specializzazione critica per gruppo; nota «Compra» spento senza classi, da vedere nel browser.
- Da 1D (#362) a un lotto dopo: N21 Qi Spells (talento offerto a opzioni finite, Ki Cutting Sight sì/no); Sprite's Spark con eredità versatile o non scelta resta «senza tipo»; Mortal Possibility mostra il bersaglio grezzo {item|…}.
- Da 1C (#363): Breath Control (1I/1J) ed Energized Spark restano aperti; 1K toglie Rogue|Avenger#2 ed Exemplar|Divine Spark and Ikons#0 da KNOWN_MISSING; il fix del limite del famiglio riconosca incredible-familiar-animist; Relinquish Control con interruttore in due posti.
- Da 1G (#366): forme fuori lista con dadi, tipi o tratti sbagliati (Coarti, Levaloch, Meladaemon, Vloriak, Aberrant/Ofalth; report fix-1g-forme.md); cave worm e sea serpent del vaso non controllano talento e apparizione; rangeRules.known.ts:118 «LACUNA VERA» forse superata.
- Da 1H/1I: Bone Magic con la scelta «occulto» resta primale (serve una casella sul talento, letta anche da Bone Caller e Bone Investiture; col Makari vince divino); morso del Kholo; nomi IT delle evoluzioni di Grande Metamorfosi (oggi slug); Talon delle creature evocate.
- Fuori lista QA ondata 1 (qa-ondata1.md FL-2…FL-6): nomi abilità spezzati a 375; Versatile-Force, Alchemical Crafting, Relinquish Control in inglese; Morente in stampa a 4 caselle con Tenace.
- Seguiti ondata 1 (report fix-1k, fix-avviso-primo-livello): Pistolero con le gesta di tutte le Vie (FL-1); Dedizione Esemplare senza Spostare l'Immanenza; passive «1 azione»; Breath Control, Energized Spark.
- Seguiti ondata 2: «incantesimo psico» in translations.ts:1086-1090 (forse «psichico»); Elementally Infused non assegna il trucchetto; editor mostri: tipo ignoto sparisce cambiando campo; «Tutto (eccetto mentale)» da verificare (PC p. 408); check:delegato non vede avvisi lint nuovi.
- Seguiti ondata 2: etichetta MAP su armi e impulsi; rituali (descrizioni vuote, costi); artigli e posture negli ikon; «Olfatto» dei compagni.
- Candidato hook (1F): avviso quando un Edit ha old_string che finisce con uno spazio (lezione in docs/lezioni/modificare-file.md).
- Layout: stampa a 375, `.ps-act-head` ad altezza fissa taglia 2 px (voce nota da #363, lotto di layout dell'ondata 3).
- Nota QA #310 (non dimostrata): GM a 375, Esc con la barra PF fuori schermo riporta la pagina in cima (closeField → barRef.focus()).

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
- «Ripristina» su una bacchetta distrutta lascia segnato il sovraccarico del giorno: una bacchetta nuova si mette togliendo quella vecchia (decisione coordinatore).

## Diario
<!-- Una riga per evento, la più recente in alto, formato «AAAA-MM-GG hh:mm — testo» (max 300 caratteri). Oltre le 15 righe le più vecchie vanno in handoff/diario/<fase>.md. -->
- 2026-12-07 — Deploy cead6a986 (solo hosting): note di CA/TS senza parentesi esterne e CA/TS inglesi tradotte (#573). Giro completo verde dopo 2 attese aggiornate e K10 rilanciato da solo; ricontrollo QA 6/7 (Skarja nel lotto 4).
- 2026-12-07 — Deploy e4de468d2 (solo hosting): #565-#572 (note incantesimi, residui creature e UI, filtro di livello, unità metriche, PNG unici non ostili). QA n252 11/11 dopo i fix (riga PNG in attesa del login), giro completo verde.
- 2026-12-06 — Deploy a3e7e1ba3 (solo hosting): fuori lista n249 (#562) e campo PNG del GM, verde nell'iniziativa (#563, #564). QA n250-n251 6/6, giro completo verde.
- 2026-12-06 — Deploy 6fd051d59 (solo hosting): testi e descrizioni delle creature, QA n249 13/13.

## Archivio
Regole per tenere il file snello (anche in [COORDINATORE.md](COORDINATORE.md) §8):
- Solo le sezioni sopra, in quest'ordine. Righe di testo al massimo 300 caratteri; file al massimo 10 KB.
- I dettagli (rilievi, file:riga, esiti dei test) stanno nei report `docs/report/<compito>.md`; qui solo una riga col rimando.
- Una sessione consegnata e unita esce da «Al lavoro» e diventa una riga di «Diario».
- «Diario» tiene le 15 righe più recenti; le altre si spostano, testo invariato, in fondo a `docs/handoff/diario/<fase>.md`.
- Alla chiusura della fase il file intero va in `docs/handoff/<AAAA-MM-GG>-<fase>.md` (più il diario), si aggiunge la riga in INDICE e si riparte da questo modello.

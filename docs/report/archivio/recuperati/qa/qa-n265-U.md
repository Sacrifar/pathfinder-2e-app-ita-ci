# QA n265-U — servitori (ramo lavoro/migliorie-6, punta 19f08b2a3)

Porta 5193. Legenda celle: OK, KO, «login» (serve qa-login), «—» (non applicabile).

**Totale: 39 righe — 34 OK, 3 KO (un solo difetto, KO-1), 2 «login» (36 e 38). Fuori lista: nessuno.**

**Sessione (righe 11, 12, 16–19, 26–38): simulata.** `scripts/qa/sessione-finta.mjs` non bastava, quindi un server di prova nello scratchpad (nessun file del repo toccato, nessun cloud) l'ha estesa: `watchMembers` (con `lastSeen` di adesso per chi è connesso), `publishSessionCharacter` (scrive nel membro il pacchetto preparato dall'app), `clearSessionInitiative`, `setSessionMinionsHidden`, `setSessionCombatantNpc` (vuoto), `watchManualOrder`, `saveManualOrder`, `addSessionMonster`. Un solo browser e un'identità alla volta; turni, ritiri e offerte spostati sulla scena. Firestore, regole e due dispositivi veri restano da provare con qa-login.

| n. | fonte (report:riga) | 1440 IT | 1440 EN | 375 IT | 375 EN | Larghezza effettiva | Esito | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | audit-k9-servitori:63 costrutto, Potenziamento Offensivo | OK | OK | OK | OK | 1440/375 | OK | 9°, fuoco: «Schianto +14 1d8+3 + 1d6» con icona fuoco, tasto danni 1d8+3+1d6, tiro «(+1d6 fuoco)», Critico (1d8+3+1d6) ×2; con «—» torna 1d8+3 |
| 2 | audit-k9-servitori:64 danno fisso Soulrider (GM) | OK | OK | OK | OK | 1440/375 | OK | Coda «1d4 più 1» (icone contundente + spirituale); «Tira danno» 3 tiri per combinazione tutti fra 2 e 5, «Critico» (1d4+1) ×2 fra 4 e 10. Il +1 entra nella formula contundente (scelta dichiarata nel report, riga 73). Fatto sul server normale, GM senza login, «Copia nel mio bestiario» |
| 3 | feat-servitori-buff:45 famiglio condizioni/effetti | KO | KO | OK | OK | 1440/375 | KO | numeri corretti (17/+9/+7/+9/+8 → Spaventato 2 15/7/5/7/6 → Eroismo 15/8/6/8/7, +/−, × e ricarica); a 1440 i selettori si aprono tagliati: KO-1 |
| 4 | feat-servitori-buff:46 compagno di classe | KO | KO | OK | OK | 1440/375 | KO | numeri corretti (23 / 12,13,11 / P11 / +13 1d8+2 → Eroismo 23/13,14,12/12/14 → Spaventato 1 22/12,13,11/11/13, finestra Ranger uguale); a 1440 selettori tagliati: KO-1 |
| 5 | feat-servitori-buff:47 costrutto | OK | OK | OK | OK | 1440/375 | OK | 18 / 7,8,6 / P6 / +8 1d8+3; Nauseato «Immune: non si applica»; Maldestro CA 17 Rifl +7; Eroismo 8,9,7 / P7 / +9 |
| 6 | feat-servitori-buff:48 aure sul lupo | OK | OK | OK | OK | 1440/375 | OK | 29 / 18,19,17 → spunta 19,20,18; «vuoto 5, empio 5»; aura spenta: righe sparite e 18,19,17. La fixture non ha compagno: aggiunto il talento Animal Companion in memoria |
| 7 | feat-servitori-buff:49 composizione sul famiglio | OK | OK | OK | OK | 1440/375 | OK | 17 / 7,9,9 / P8 → «da te» con «solo se: Paura» → 8,10,10. «Lancia» del trucchetto non accende nulla: accesa da +Bonus → Effetti (EN/375: activeEffects copiato dal giro 1440 IT). Il famiglio richiede almeno 1 abilità: scelto Fiuto |
| 8 | feat-servitori-buff:50 privo di mente | OK | OK | OK | OK | 1440/375 | OK | Scheletro Goblin (EN Deadtide Skeleton Guard): «Privo di mente: gli effetti mentali non si applicano»; scheda (CA, TS, Percezione, Colpi) identica prima e dopo |
| 9 | feat-servitori-buff:51 riposo | OK | OK | OK | OK | 1440/375 | OK | riposo lungo: carta tolta, numeri di partenza |
| 10 | feat-servitori-buff:52 pannelli a 375 | — | — | OK | OK | 375 | OK | Compagni, finestra Ranger e finestra Inventore: «+ Condizione»/«+ Effetto» davanti, scorrono, × 44×44 e Indietro chiudono solo il pannello |
| 11 | feat-servitori-buff:53 PG, Spaventato nei turni (sessione) | OK | OK | OK | OK | 1440/375 | OK | Spaventato 2 su PG e famiglio → 1 a fine turno, poi sparisce a fine turno successivo, insieme. Turni mossi sulla sessione finta; serve qa-login per il vero. A 1440 IT aggirato KO-1 con uno stile iniettato nella pagina di prova |
| 12 | feat-servitori-buff:54 turni, round dell'Eroismo (sessione) | OK | OK | OK | OK | 1440/375 | OK | famiglio 100 → 99 → 98 all'inizio del proprio turno, identico all'Eroismo del PG (il primo turno dopo l'accensione fuori turno non scala). Sessione finta; serve qa-login per il vero |
| 13 | feat-servitori-buff:56 postura Cineticista | OK | OK | OK | OK | 1440/375 | OK | CA famiglio 28 → 29 con «Scudi Frantumati · da te» (EN Shattershields) → 28 spento |
| 14 | feat-servitori-buff:57 resistenze | KO | KO | OK | OK | 1440/375 | KO | valori corretti (fuoco 10 → 15, una carta sola, sparisce con ×; finestra Ranger «Resistenza fuoco 15»; costrutto uguale); a 1440 su famiglio e compagno il selettore è tagliato: KO-1 |
| 15 | feat-servitori-buff:82 immunità del costrutto | OK | OK | OK | OK | 1440/375 | OK | elenco di 14 voci esatto IT/EN; Forma di Sabbia non ripete «sanguinamento» (la riga di stampa è nella 22) |
| 16 | feat-servitori-buff-2:56 offerta Inno Coraggioso (sessione) | OK | OK | OK | OK | 1440/375 | OK | «Dagli alleati» col nome di A; spuntata → «da A · round rimasti: 2», riga sparita, PG di B invariato; «paura» → TS +10/+8/+10. Offerta pubblicata dall'app e riprodotta sulla pagina di B; serve qa-login per il vero |
| 17 | feat-servitori-buff-2:57 ritiro e nuova offerta (sessione) | OK | OK | OK | OK | 1440/375 | OK | ritirata: carta sparita da sola, TS +9/+7/+9; riofferta e ripresa: spunta «paura» spenta. Sessione finta; serve qa-login per il vero |
| 18 | feat-servitori-buff-2:58 Aura di Vita offerta (sessione) | OK | OK | OK | OK | 1440/375 | OK | accettata per il famiglio (Resistenza vuoto 5), la riga del PG nel pannello situazionale di B resta. Sessione finta; serve qa-login per il vero |
| 19 | feat-servitori-buff-2:59 evocazione priva di mente (sessione) | OK | OK | OK | OK | 1440/375 | OK | con bardo e campione in sessione: sotto l'evocazione solo le aure del campione, Inno Coraggioso assente. Sessione finta; serve qa-login per il vero |
| 20 | feat-servitori-buff-2:63 stampa con Spaventato | OK | OK | OK | OK | 1440/375 | OK | pagina 5: CA 21, TS +10/+11/+9, «Effetti e condizioni: Spaventato 2» (EN Frightened 2) |
| 21 | feat-servitori-buff-2:64 famiglio con Abile | OK | OK | OK | OK | 1440/375 | OK | Arcano +6 → Spaventato 1 +5, scheda e stampa |
| 22 | feat-servitori-buff-2:65 resistenze in stampa | OK | OK | OK | OK | 1440/375 | OK | compagno e famiglio «fuoco 10», costrutto «Resistenza fuoco 10» + riga «Immunità»; nessuna pagina sfora (controllo a 1440 IT/EN) |
| 23 | feat-servitori-iniziativa:78 Guardiano Spirituale | OK | OK | OK | OK | 1440/375 | OK | nota «Non è una creatura…», PF 70→60→59→60, resta dopo ricarica; tasti 44×44 a 375 (32 a 1440) |
| 24 | feat-servitori-iniziativa:79 Armamento e Arma Spirituale | OK | OK | OK | OK | 1440/375 | OK | carte con la nota, senza PF |
| 25 | feat-servitori-iniziativa:80 riposo lungo, tre carte | OK | OK | OK | OK | 1440/375 | OK | 0 carte, activeEffects vuoto |
| 26 | feat-servitori-iniziativa:84 riga del famiglio (GM + giocatore) | OK | OK | OK | OK | 1440/375 | OK | pannello scheda (1440), linguetta Iniziativa (375) e tabella GM: sotto il PG «Mimì · Famiglio · PF 25/25 · 2 azioni» (EN «Familiar · HP · 2 actions»), rientro 12 px, senza frecce né numero; sul GM c'è «Nascondi» (previsto dai seguiti). Trasporto simulato; Firestore e regole: serve qa-login |
| 27 | feat-servitori-iniziativa:85 due compagni e PF (GM + giocatore) | OK | OK | OK | OK | 1440/375 | OK | due righe «Pallido»/«Fenrir · Compagno animale»; −10 PF dalla carta → il GM vede Pallido 158/168, Fenrir 134/134. Trasporto simulato; Firestore e regole: serve qa-login |
| 28 | feat-servitori-iniziativa:86 evocazione e Sostieni (GM + giocatore) | OK | OK | OK | OK | 1440/375 | OK | «Evocato · PF · 2 azioni», poi «Da sostenere»/«Sostenuta» (EN To Sustain/Sustained), congedata sparisce; con 8 evocazioni + Guardiano: Guardiano visibile, ultima riga «+1 non in elenco». Evocata fuori turno, al 1° turno risulta già «Sostenuta»: «Da sostenere» compare dal turno dopo (il lancio vale come sostegno). Copie 2–8 scritte in memoria. Trasporto simulato; serve qa-login |
| 29 | feat-servitori-iniziativa:87 Guardiano in iniziativa (GM + giocatore) | OK | OK | OK | OK | 1440/375 | OK | «Guardiano Spirituale · Incantesimo sostenuto · PF 50/50» (rango 5), senza «azioni»; −10 → 40/50 anche dal GM; dopo due turni e svuotamento la riga sparisce e l'effetto si toglie dalla scheda. La scrittura di «Svuota iniziativa» è simulata (turni e svuotamento fatti sulla scena, tasto del GM non premuto): conferma con qa-login |
| 30 | feat-servitori-iniziativa:88 turni e frecce (GM + giocatore) | OK | OK | OK | OK | 1440/375 | OK | sulla tabella GM «Turno successivo» ×3 (p1 → p2 → p1, round 2) e freccia «giù»: le righe figlie seguono il PG, non prendono mai il turno, le combattenti restano 2. Ordine manuale aggiunto alla sessione finta; dopo la freccia controllata solo la tabella del GM, non il pannello del giocatore. Trasporto simulato; serve qa-login |
| 31 | feat-servitori-iniziativa:89 senza GM | OK | OK | OK | OK | 1440/375 | OK | la riga del famiglio compare su `/gm/session` (senza GM) e sulla scheda. Trasporto simulato; Firestore e regole: serve qa-login |
| 32 | fix-servitori-seguiti:76 Nascondi sulla tabella del GM | OK | OK | OK | OK | 1440/375 | OK | una riga sparisce, «Mostra nascosti (1)» (EN «Show hidden (1)»), resta dopo ricarica; tasti alti 44 a 375 e dentro lo schermo (22 a 1440). Trasporto simulato; Firestore e regole: serve qa-login |
| 33 | fix-servitori-seguiti:77 il giocatore non ha tasti | OK | OK | OK | OK | 1440/375 | OK | con una riga nascosta dal GM il giocatore ne vede due, senza tasti (pannello 1440, linguetta 375). Trasporto simulato; serve qa-login |
| 34 | fix-servitori-seguiti:78 GM in pannello/linguetta | OK | OK | OK | OK | 1440/375 | OK | sulla scheda la riga nascosta manca; «Mostra nascosti (1)» la ridà a scheda, tabella e giocatore. Trasporto simulato; serve qa-login |
| 35 | fix-servitori-seguiti:79 doppione vero | OK | OK | OK | OK | 1440/375 | OK | creatura aggiunta dal Bestiario del GM (bestiario seminato) e «Nascondi» sotto il PG: resta solo la riga fra i mostri con PF 6/6 e «Dai il turno». Trasporto simulato; serve qa-login |
| 36 | fix-servitori-seguiti:80 Svuota iniziativa | login | login | login | login | — | login | **serve qa-login**: la riga ricompare per ciò che scrive `clearSessionInitiative` su Firestore, che la sessione finta non esegue |
| 37 | fix-servitori-seguiti:81 Guardiano senza tasto | OK | OK | OK | OK | 1440/375 | OK | sulla tabella del GM la riga del Guardiano non ha «Nascondi». Trasporto simulato; serve qa-login |
| 38 | fix-servitori-seguiti:82 senza GM | OK | OK | OK | OK | 1440/375 | login | nessun tasto «Nascondi» (verificato 4/4; senza GM l'app dà `gm: false` e `gmMinionHiding` si ferma comunque su `session.gmless`). La metà «Svuota iniziativa funziona senza errori»: **serve qa-login** |
| 39 | fix-servitori-seguiti:83 tasti −/+ dei round a 375 | — | — | OK | OK | 375 | OK | carta Eroismo accesa dal gioco: «−» e «+» 44×44 («+» spento al massimo). La composizione a 1 round non ha tasti |

## KO

**KO-1 (alta) — a 1440 «+ Condizione» e «+ Effetto» di famiglio e compagno animale si aprono tagliati dentro la scheda del pet.** Righe 3, 4, 14.

- Passi: scheda → «Compagni» → sulla carta del famiglio (`D-strega-famiglio-L5`) o del compagno (`Q18-ranger-gittata-L8`) «+ Condizione» o «+ Effetto», col mouse. Basta la fixture liscia, senza sessione.
- Atteso: finestra a tutto schermo, con titolo, «×» e «Aggiungi» raggiungibili.
- Visto: il velo è grande quanto la carta (famiglio 930×440 da y=415; compagno 930×1097 da y=561) invece di 1440×900. Famiglio: finestra da y=253 a 1018, «×» coperto dalle linguette o dalla colonna. Compagno: finestra da y=727 a 1492, quasi tutta sotto lo schermo. Muovendo il mouse il selettore degli effetti del famiglio salta tra le due misure (sfarfallio).
- Causa verificata: `.card:hover { transform: translateY(-2px) }` (`src/styles/index.css:274-277`) fa della carta il riferimento del velo `position: fixed`; i selettori sono disegnati dentro la carta (`src/components/desktop/MinionEffects.tsx:157` e `:166`). Iniettando nel browser `.card:hover{transform:none}` il velo torna 1440×900 (8 misure su 8).
- Non toccati: evocazioni e costrutto a 1440 (velo 1440×900); famiglio e compagno a 375. Misurato in italiano (il CSS non dipende dalla lingua). I giri precedenti davano OK perché lo script scorre da solo fino ai tasti; i valori delle righe 3, 4 e 14 restano corretti.
- Stesso selettore usato anche nelle righe 9, 11, 12, 20, 21 e 22 (solo per preparare il caso): restano OK perché i loro attesi valgono; da riprovare a 1440 dopo la correzione.
- Finestra del Ranger misurata a 1440: non toccata (velo 1440×900, «×» cliccabile).

## Fuori lista

Nessuno.

## Fixture create

Nessun file nel repo: solo modifiche in memoria al momento di seminare.
- Riga 6: `G-campione-aura-L14` + talento Animal Companion (la fixture non ha la linguetta Compagni); Lupo aggiunto dall'interfaccia.
- Righe 7 e 13: `G-bardo-composizioni-L5` e `G-cineta-scudi-frantumati-L12` + talento Familiar; famiglio aggiunto dall'interfaccia con l'abilità Fiuto (senza abilità «Aggiungi» resta spento).
- Sessione finta: nomi dati in memoria a `D-strega-famiglio-L5` («Strega QA») e `G-chierico-L5` («Chierica QA»), che nella fixture non ne hanno.
- Riga 28: evocazioni 2–8 copiate in memoria dalla prima.
- Riga 35: bestiario del GM seminato con il «Guerriero goblin» di `scripts/qa/gm/bestiario.json` rinominato come la creatura evocata (PF 6, non quelli dello scheletro).

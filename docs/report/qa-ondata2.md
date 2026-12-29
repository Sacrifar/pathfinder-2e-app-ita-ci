# QA con login: ondata 2 dei fix

Base: `origin/lavoro/migliorie-6` a `93307737d`, dati rigenerati, server 5181 (GM) e 5182 (giocatore) riavviati, login validi.

Pannello browser, finestra emulata a 1440×900 e 375×812, italiano salvo dove la riga chiede anche l'inglese.

**Metodo:** le schede di prova «QAO2 …» sono costruite nella pagina con le funzioni dell'app (`createEmptyCharacter` + `recalculateCharacter`) o copiando le fixture di `scripts/qa/fixtures`; alcune scelte e alcuni stati (abilità del famiglio, legami degli ikon, stato dello scudo, armatura indossata, rune) sono impostati nei dati salvati. Molti pulsanti sono premuti da script nella pagina. Per le finestre di classe (righe 2I e 2J, soprattutto a 375 ma in parte anche a 1440: Guardiano, Druido, Monaco, Barbaro) il controllo è in parte automatico: ricerca di parole inglesi comuni nel testo delle linguette (la lista **non comprende i tipi di danno**) e, a 375, di elementi fuori schermo; **non è uno sguardo a ogni schermata**. Le voci attese risolte di 2K, 2L («XP», nessuna voce), 2P e 2R (le nove della tabella) **non sono più** in `lingua-layout-noti.json`; per `archetipo-psichico` e `archetipo-taumaturgo` restano solo voci «bersaglio piccolo» dei pulsanti delle linguette. `qa:flussi` e `qa:lingua-layout` non lanciati, come da brief.

## Esito

121 righe su 121 (114 dei report 2A-2T, 7 del cloud con login).

- **Cinque difetti, in sei righe:** A2 (DIF-1), A1 (DIF-2), E1 (DIF-3), I2 (DIF-4), P1 e T7 (DIF-5). Due **medi** (DIF-3, DIF-5), tre **bassi**.
- **Cloud con login (U1-U7): tutte OK.**
- **Righe non provate del tutto o in una larghezza** («NP», «non provato», «non riletto» in tabella): C3, F4, F5, I4, K4, K7, O3, Q3, T4. Interamente non provate: F5 e T4. In altre righe il testo della cella dice quale sotto-caso manca (A3, A4, E3, J8, K5, L5, T5).
- Fuori lista: 15 (FL-1…FL-15); l'origine (nuova o preesistente) **non è stata verificata** per nessuno.
- Nessun difetto su Shamal, Taren, Horatio: non aperti né modificati; nel cloud `updatedAt` e impronta del contenuto sono identici prima e dopo.

## Righe

| Id | Report | Riga | 1440 | 375 |
|---|---|---|---|---|
| A1 | 2a | Finestra dadi di un incantesimo con attacco: etichetta PAM sopra −5/−10, tasti | OK | **DIF-2** (cella vuota); il resto OK, tasti 44 px |
| A2 | 2a | Incantesimo con attacco: tre pulsanti d'attacco + danno, critico, triplo | **DIF-1** (primo tasto tagliato) | OK |
| A3 | 2a | Buff +2 ai tiri per colpire con condizione: spunta in incantesimo ed Esplosione Elementale | OK (+7 → +9, tiro «(+2 QAO2 mira)»; Esplosione +12 → +14) | OK per l'incantesimo (spunta presente, armata solo a 1440); Esplosione non provata a 375 |
| A4 | 2a | Titoli di danno, critico e cura con Potenza Stregonesca | OK per danno (2d6 → 2d6+1) e cura (1d8 → 1d8+1); titolo del critico non provato | — |
| B1 | 2b | Esemplare, «Arma legata agli ikon d'arma» | OK (nomi italiani, «(2)», solo ammesse, «Arma non più nello zaino» disattivata) | OK («non ammessa» disattivata, resta nella tendina) |
| B2 | 2b | Campione, tendina dell'Armamento Benedetto | OK (nomi italiani, «(2)») | OK («Arma non più nello zaino» disattivata) |
| B3 | 2b | Due copie: danno spirituale e specializzazione critica solo su quella legata | OK (Esemplare: tutti i Colpi hanno +2 dal privilegio «Colpo Spirituale», solo la copia legata ha +4; Campione: runa e specializzazione solo sulla scelta) | OK (Campione) |
| B4 | 2b | Opzioni di un'arma legata a un ikon: anteprima con gli effetti | OK (anteprima +4 sulla legata, +2 sull'altra) | OK (+4 sulla legata) |
| B5 | 2b | «Copia blocco statistiche»: pile con «×N» | OK («Torch (Bulk L) ×5») | OK |
| C1 | 2c | Rituali, «Sfoglia»: nomi e descrizioni in italiano | OK | OK (si arriva da Incantesimi → Rituali; vedi FL) |
| C2 | 2c | «Confondere l'Occhio e Confondere la Mente»: browser e carta | OK (prove e costo in italiano, uguali) | OK per nome e descrizione; prove e costo non mostrati a 375 (vedi FL) |
| C3 | 2c | Stesso browser in inglese | OK | non provato (a 375 non c'è il pannello con prove e costo) |
| D1 | 2d | Elenco abilità del famiglio e caselle sotto la riga | OK (90 voci offerte alla Strega di prova; le caselle non deselezionano) | OK |
| D2 | 2d | Contatore delle scelte di Abile | OK (3/3 con Abile ×2 + 1) | OK |
| D3 | 2d | Famiglio Psicopompo/specifico: avviso delle scelte riservate | OK (due avvisi, Psicopompo) | OK |
| D4 | 2d | Carta del famiglio con Volatore, Fiuto, Abile, Resistenza | OK | OK |
| D5 | 2d | Abilità salvata inventata: avviso e pulsante | OK (avviso) | OK («Togli l'avviso» toglie la voce) |
| D6 | 2d | «Modifica abilità»: caselle salvate spuntate | OK | OK |
| D7 | 2d | Editor compagni personalizzati: elenco di 101 voci usabile | OK (101) | OK |
| D8 | 2d | Famiglio Radioso: «malvagio N», «vuoto N»; fixture strega-famiglio | OK («malvagio 2, vuoto 2»; fixture senza avviso) | OK (carta vista a schermo solo in parte) |
| E1 | 2e | Striscia «Concessi da oggetti» (bacchetta, Gate Attenuator, Cappello del Trovatore) | **DIF-3** (numeri troncati con «…») | OK (vanno a capo) |
| E2 | 2e | Stampa incantesimi, stessi oggetti | OK («Attenuatore del Portale · Attacco +7 · CD 17» intera; vedi FL) | — |
| E3 | 2e | Spada con Fiammante: titoli di danno e critico, etichetta del tiro | OK (colore dei dadi non confrontabile) | OK (titoli; etichetta del tiro non riletta) |
| F1 | 2f | Spadaccino + Fibbia Elegante + buckler alzato: +2 | OK (distintivo, pulsante, suggerimento; CA +2) | OK |
| F2 | 2f | Scudo torre con «Mettersi al Riparo»: +4 / +2 | OK | OK |
| F3 | 2f | Opzioni armatura con Fibbia: «Con scudo alzato» | OK (21 = intestazione) | OK |
| F4 | 2f | Stampa di un goblin senza taglia: «Piccolo» | non riletto (pagina di stampa letta a 375) | OK |
| F5 | 2f | Scudo di materiale del pacchetto: stesso «Rott.» in stampa e Difesa | NP (serve un materiale personalizzato completo) | NP |
| G1 | 2g | Traditional Resistances + Dragonblood: «solo se» con la tradizione | OK (senza esemplare niente spunta; Adamantino → «Primordiale, Primordiale») | OK |
| G2 | 2g | Condizioni tradotte (Bastone Atmosferico, Amico della Tana) | OK («movimento forzato») | OK («contatto nell'insediamento») |
| G3 | 2g | Inglese: Virtuoso Performer «only if» | OK («only if: Action: Perform (Singing)», talento «Virtuosic Performer») | OK |
| H1 | 2h | Righe situazionali col nome italiano (Channeled Protection, Occhiali dell'Alchimista) | OK («Danni: Bomba Alchemica») | OK |
| H2 | 2h | Tendine: Five-Gods Ram, Palatine Enchantment, Worldsphere Gravity | OK | OK |
| H3 | 2h | Taumaturgo, «Conoscenza Esoterica» | OK | OK (scheda Abilità) |
| H4 | 2h | Difese: resistenze di Capriola del Giullare e Cammino dello Spirito | OK | OK |
| I1 | 2i | Inventore arma: «Arma base» «(Marziale)»/«(Semplice)» | OK (99 voci) | OK |
| I2 | 2i | Polimata esoterico, «Aggiungi incantesimo»: tratti italiani | OK | **DIF-4** («Confondere» spezzato a metà parola); tratti italiani |
| I3 | 2i | Strega: tradizione e rarità del patrono | OK («Occulto», «Raro», «Comune») | OK |
| I4 | 2i | Catalogo Talenti: «Non comune» e title del costo | OK (scheda Talenti → «Sfoglia talenti»: testo «Non comune», titoli «Azione», «Reazione»; vedi FL-15) | non provato |
| I5 | 2i | Campione 18 Forma Celestiale: tendina del tratto del servitore | OK («Arconte / Angelo / Azata») | OK (finestra del Campione) |
| I6 | 2i | Tiri salvezza: title e «privilegi dei tiri salvezza» | OK (suggerimento «… (Corpo Sacro)») | OK («Privilegi di classe sui tiri salvezza (2)») |
| I7 | 2i | Impulsi: «Comp» e dettaglio azione base «Generale» | OK | OK |
| I8 | 2i | Inglese: tratti con la maiuscola | OK (Sfoglia e dettaglio) | OK (scheda, Sfoglia, dettaglio) |
| J1 | 2j | Psichico: mente conscia, incantesimi concessi, psiche | OK | OK |
| J2 | 2j | Magus: studio, «Incantesimo del Confluire» | OK | OK |
| J3 | 2j | Chierico: epiteto, scheda Fonte | OK («Sarenrae — Il Fiore dell'Alba») | OK (nessun inglese) |
| J4 | 2j | Inventore costrutto: carta | OK | OK (nessun inglese, niente fuori schermo) |
| J5 | 2j | Monaco, armi monastiche avanzate: danno e gittata nella carta | OK (con Posizione dell'Arciere Monastico e arco: «Gittata 30 m / 90 m») | OK (niente scorrimento di lato) |
| J6 | 2j | Dedizione del Taumaturgo, scheda Esoterica | OK | OK |
| J7 | 2j | Druido: tendina del tipo di drago | OK (nomi italiani) | OK (nessun inglese) |
| J8 | 2j | Barbaro: resistenze | OK («Resistenza Furiosa: Perforante e il tipo di danno del soffio del tuo drago»; in Difese «Perforante 3») | OK (nessun inglese comune; riga non riletta) |
| J9 | 2j | Polimata esoterico: descrizioni | OK | OK |
| J10 | 2j | Guardiano: titoli | OK | OK |
| K1 | 2k | Abilità bonus di INT: sigle italiane | OK | OK |
| K2 | 2k | GM, Bigino, condizioni: «Penalità di stato…» | OK | OK |
| K3 | 2k | Forma di battaglia: «di stato (Forma Selvaggia)» e nota CA | OK (Forma Animale, Orso) | — |
| K4 | 2k | Editor effetti personalizzati: «Stato» | non riletto | OK (editor dello scudo personalizzato) |
| K5 | 2k | Scudo: «Runa di Rinforzo» (opzioni, Campione, dettaglio, collegamento) | OK per opzioni e testo del Campione; collegamento del dettaglio non aperto | OK (come a 1440) |
| K6 | 2k | Oggetto personalizzato scudo: «PF» | OK | OK |
| K7 | 2k | Sigle: abilità sovrapposta e mente subconscia | Mente subconscia OK («Attributo chiave: CAR»); finestra dell'abilità sovrapposta NP (non sono riuscito ad aprirla) | NP |
| K8 | 2k | Nomi nuovi di talenti e azioni nelle liste | OK (Sfoglia) | OK (anche «Cambiare Tradizione della Focalizzazione», due righe intere) |
| K9 | 2k | «Focalizzazione Collegata 1/1» e riposo dello Psichico | OK | OK (il pulsante sta nella finestra; riposo non riaperto) |
| K10 | 2k | Voci LL attese risolte (controllo sul file) | OK (nessuna voce `abilita-bonus-int` né sigle CHA/DEX/WIS) | — |
| L1 | 2l | Bigino, tabella PE | OK | OK (la tabella scorre di lato) |
| L2 | 2l | Difficoltà: «Banale (20 PE)» e avvisi | OK (10 PE) | OK (10 PE; vedi FL) |
| L3 | 2l | Striscia del tracker: «Banale · 20 PE» | OK (10 PE) | OK (10 PE) |
| L4 | 2l | Editor incantesimi: metri salvati e riaperti | OK (salvati «30 feet», riaperti «9 m»; riga dell'incantatore «9 m») | OK |
| L5 | 2l | Virgola decimale (monete, creazione, inventario) | OK (catalogo, acquisto, dettaglio, totale; creazione e vendita non provate; vedi FL-4) | OK (catalogo e totale) |
| L6 | 2l | Slot dello scudo: icone, «Durezza» | OK («Durezza» solo come etichetta dell'icona) | OK |
| L7 | 2l | «Ingombro: L» (catalogo, opzioni armatura) | OK (catalogo e dettaglio; armatura leggera di Ingombro L non provata nelle opzioni) | OK |
| L8 | 2l | Editor incantesimi: segnaposto in metri | OK | OK (non tagliati) |
| M1 | 2m | Famiglio: righe, PF, danno che resta | OK (20/25 resta dopo la ricarica) | OK |
| M2 | 2m | Eidolon Angelo / Bestia: titolo, abilità, Taglia | OK (Angelo con menu Medio/Piccolo, Bestia senza) | OK (elenco lungo leggibile) |
| M3 | 2m | Shrink Down: «Taglia ridotta» | OK («Rimpicciolire: taglia ridotta»; Piccolo → portata 1,5 m) | OK |
| M4 | 2m | Phase Out: resistenza e nota | OK (compare e sparisce con la spunta) | OK (carta nei margini; spunta provata a 1440) |
| M5 | 2m | Weighty Impact: Spingere e Sgambettare | OK («Spinta, Sgambetto» e nota) | OK |
| M6 | 2m | Lupo: «Fiuto (impreciso, 9 m)» | OK | OK |
| N1 | 2n | Black Pudding: immunità | OK («Colpi critici, Precisione, Visivo»; letto su «Forma di Melma», senza tendina della variante) | — |
| N2 | 2n | Babau: «Ferro freddo» | OK | — |
| N3 | 2n | Corale: «Inno Penetrante» (anche nei dadi) | OK | — |
| N4 | 2n | Legno: «Seme», «Vulnerabilità all'Ascia» | OK | — |
| O1 | 2o | EN: Sfoglia, danno persistente di incantesimo e bomba | OK («persistent acid damage», «persistent fire damage») | OK |
| O2 | 2o | EN: Mago, School of Unified Magical Theory senza @UUID | OK | OK |
| O3 | 2o | GM: danno persistente in italiano, anche creatura salvata prima | OK (archivio, Olobigonde, vedi FL); creatura salvata prima del fix: NP | OK (testo); salvata prima: NP |
| P1 | 2p | Divinità: nomi italiani e righe | OK | **DIF-5** (i due nomi della riga troncati); nomi italiani |
| P2 | 2p | Archetipo Psichico: «Trucchetti psi» | OK | OK |
| P3 | 2p | Archetipo Taumaturgo: frase italiana | OK | OK |
| P4 | 2p | Evocazione: suggerimento «Volontà Prodigiosa» | OK (suggerimento del tiro salvezza del Mago) | — |
| P5 | 2p | Sfoglia talenti (voci per nuova esclusione, controllo sul file) | OK (resta una sola voce, di altro tipo: bersaglio piccolo a 375) | — |
| P6 | 2p | Impulsi: «Aria: Giunzione …» | OK | — |
| P7 | 2p | Psichico, «Mente Conscia»: «Trucchetti psi» | OK | OK |
| Q1 | 2q | Resistenze e immunità: 6 voci in più, «Sanguinamento» | OK | OK |
| Q2 | 2q | Opzioni arma «Danno extra»: 15 tipi; riga «sacro» salvata | OK | OK |
| Q3 | 2q | Pacchetto: tendine «danno extra» e «resistenza» | non riletto (stesse tendine) | OK (danno extra: 17 voci, senza «Fisico»/«Tutti», con «Precisione»; resistenza: 19) |
| Q4 | 2q | Buff personalizzato, resistenza: «Sanguinamento» | OK | OK |
| R1 | 2r | Incantesimi focalizzazione e innati: aree | OK («emanazione di 18 m» su due righe) | OK (schede) |
| R2 | 2r | Pannello stretto (710–745 px): colonna Area | OK (pannello 732 px a finestra 1240: Area 62 px, «emanazion/e» spezzata, non copre «Lancia») | — |
| R3 | 2r | Pacchetto personalizzato e Pet: linguette | OK | OK (su più righe, sotto resta l'elenco) |
| R4 | 2r | GM Nuovo incontro: tendina e righe | OK | OK |
| R5 | 2r | Editor mostri: «Aggiungi danno secondario o effetto» | OK (una riga) | OK (due righe) |
| R6 | 2r | `/gm/session` senza sessione | OK | OK |
| S1 | 2s | Concordance Researcher: quattro Conoscenze | OK (ogni casella senza i piani presi; le quattro tra le abilità) | OK (valori nel Piano) |
| S2 | 2s | Hammered by Fate: tre voci | OK («Conoscenza (Diavoli)») | OK (valore nel Piano) |
| S3 | 2s | Working Student: testo libero salvato | OK (da «Lavoro» al testo scritto, salvato; vedi FL) | OK (resta dopo la ricarica) |
| S4 | 2s | Studente di Tiro con l'Arco, Mago | OK (81 voci; arco +8, spada +3; 2° incremento senza penalità) | OK (competenza sulla carta; finestra del tiro non riaperta) |
| S5 | 2s | Art Tutor: «Tratto di persona» | OK (8 voci; «Studioso» → «Conoscenza (Accademia)») | OK (valore nel Piano) |
| T1 | 2t | Opzioni arma: «Runa Potenza», «Runa Colpo Potente», nota senza dadi | OK (nota sull'Ankylostar; vedi FL per le bombe) | OK |
| T2 | 2t | Opzioni armatura: nomi | OK | OK |
| T3 | 2t | Nome lungo dell'arma con rune (carta, stampa, inventario, attivazioni) | OK | OK (va a capo senza tagli) |
| T4 | 2t | Dettaglio del danno: «Runa Colpo Potente» | NP: non ho trovato una schermata che mostri il dettaglio per voci (vedi FL) | NP |
| T5 | 2t | Campione, Scudo Benedetto: «Runa di Rinforzo concessa» (IT/EN) | OK («Minore» / «Minor»; caso dello scudo che ha già la runa giusta non provato) | OK |
| T6 | 2t | Gloom Blade: «L'arma agisce come se avesse…» | OK («Runa Potenza +2, Runa Colpo Potente (Lama Cupa)») | OK |
| T7 | 2t | Quattro rune mitiche nel negozio/Sfoglia | OK (titoli nuovi; le descrizioni usano ancora le parole di prima, come previsto) | **DIF-5** (tre titoli su quattro troncati nell'elenco) |
| T8 | 2t | Progetti di artigianato nuovo e salvato col nome di prima | OK (salvato: letto col nome nuovo, il ritiro lo chiude) | OK (progetto nuovo; vedi FL) |

## Righe del cloud con login

| Id | Riga | Esito |
|---|---|---|
| U1 | GM con sessione e giocatore collegato: stampa | OK (1440): rune coi nomi nuovi e «+1d6 precisione» |
| U2 | GM con sessione: striscia del combattimento con «PE» | OK (1440 e 375): «Banale · 10 PE» in `/gm/session` (1440) e nel Pannello GM |
| U3 | GM con sessione: difficoltà dell'incontro | OK (1440 e 375): «Banale (10 PE)», avviso «non dà PE» |
| U4 | GM con sessione: schermate GM ritoccate da 2R | OK: R4 e R5 a 1440 e 375 con la sessione aperta; R6 dopo la chiusura |
| U5 | Scheda nel cloud riaperta: Studente di Tiro con l'Arco senza scelta | OK: «Scelta richiesta», arco lungo +1 e spada lunga +3 (non addestrato) |
| U6 | Scheda nel cloud riaperta: rune «Colpo Potente» | OK: «+2 Colpo Potente (Maggiore) Spada Lunga», voce salvata «Colpo Potente (Mitico)», tendine delle rune giuste |
| U7 | Scheda nel cloud riaperta: tipi di danno salvati con «precisione» | OK: «+1d6 precisione» e la riga «sacro» restano in carta, opzioni e stampa |

## Metodo del cloud

La scheda «QAO2 cloud vecchia» **non è vecchia davvero**: è costruita con le funzioni dell'app e poi data la forma di prima dei fix (Studente di Tiro con l'Arco senza arma scelta, spada con il nome salvato «+2 Colpitore Maggiore Spada Lunga», voce «Colpo Potente Mitico», progetto di artigianato finito «Colpo Potente Mitico», danni extra «precisione» e «sacro»). È stata caricata nel cloud, tolta dal solo browser (senza il comando di cancellazione dell'app) e riscaricata alla ripartenza: `updatedAt` identico, nessuna cancellazione nuova (180 prima e dopo). Per vedere il pannello Artigianato ho poi aggiunto una formula alla scheda.

## Difetti

### DIF-1 (A2, bassa): il primo tasto d'attacco di un incantesimo è tagliato a 1440
- **Passi:** Stregone con «Accensione» → Incantesimi → icona delle azioni (finestra dei dadi).
- **Visto:** «Attacco incantesimo (+7)» va su più righe in un tasto alto 26 px con 36 px di testo: tagliato sopra e sotto. Gli altri tasti stanno. A 375 il tasto è alto 44 px e si legge.

### DIF-2 (A1, bassa): cella vuota nella griglia a 375
- **Visto:** nella griglia a 2 colonne, a destra di «Attacco incantesimo (+7)» resta una cella vuota, perché il blocco «Penalità per attacchi multipli» va a capo. Etichetta, tasti affiancati e altezza 44 px sono a posto.

### DIF-3 (E1, media): «Concessi da oggetti» a 1440 taglia i numeri dell'oggetto
- **Passi:** Stregone con Bacchetta Magica, Attenuatore del Portale e Berretto del Trovatore investiti → Incantesimi → Incantesimi innati.
- **Atteso:** i numeri accanto al nome dell'oggetto vanno a capo senza tagli.
- **Visto:** le righe stanno su una sola riga troncata con «…» (larghezza 220 px su 323-470): «Disidratare · Attenuatore del Portale · …». «Attacco incantesimo +7» e «CD incantesimo 17» non si leggono, e il suggerimento al passaggio del mouse non li riporta. A 375 vanno a capo e in stampa la riga è intera.

### DIF-4 (I2, bassa): un nome spezzato a metà parola nel Polimata esoterico a 375
- **Passi:** Bardo con musa Polimata e Polimata Esoterico → Preparazione giornaliera → Libro incantesimi → «Aggiungi».
- **Visto:** «Confondere» si legge «Confo / ndere» (`overflow-wrap: anywhere`). Gli altri nomi visti vanno a capo per parole; i tratti sono italiani.

### DIF-5 (P1 e T7, media): in Sfoglia a 375 i nomi lunghi sono illeggibili
- **Passi:** Sfoglia → Divinità → «Fioriture» o «Srikalis»; Sfoglia → Equipaggiamento → «Potenziamento dell'Arma (+4)».
- **Visto:** il nome sta in due righe e poi è troncato; accanto, le etichette gli lasciano poco spazio. Si legge «Fioritu / re…», «Srikalis, Sritaming e…», «Potenziam / ento…» (anche spezzati a metà parola). Sono troncati anche «Potenziamento dell'Armatura (+4)» e «Colpo Potente (Mitico)»; «Resiliente (Mitico)» sta. A 1440 i nomi sono interi. Nell'elenco delle Azioni, dove c'è una sola etichetta, «Cambiare Tradizione della Focalizzazione» sta intero.

## Fuori lista

Le gravità sono una mia stima.

- **FL-1 (media, 375):** sulla carta di un Colpo con specializzazione critica attiva, «ABILITATO» va a capo **una lettera per volta** e il testo dell'effetto si stringe nella colonna accanto a «Danni» (visto sull'arco lungo di un Mago di 5°).
- **FL-2 (media):** a 375 non c'è la linguetta Rituali (`RitualsPanel` è montato solo in `SheetTabContent.tsx`, la scheda desktop): da Incantesimi → Rituali la riga mostra «1 ora — — —» e il browser non mostra prove né costo.
- **FL-3 (media):** ritirare un progetto di artigianato finito lo toglie ma **non aggiunge l'oggetto** all'inventario (`CraftingPanel.tsx`, `handleCompleteProject`: «TODO: Add item to inventory»).
- **FL-4 (bassa):** in Sfoglia → Equipaggiamento, in italiano, la Torcia ha «Prezzo: 0.01 mo» e «Ingombro: 0.1» (nel catalogo della scheda: «0,01 mo» e «L»); sono le due cose che 2L corregge altrove.
- **FL-5 (bassa):** Esemplare con la Lama Scintillante non legata: sotto le carte la spunta è in inglese, «+2 Spirituale Gleaming Blade: +2 spirit».
- **FL-6 (bassa):** a 375, finestra Benedizioni: con «Arma non più nello zaino» resta scritto «Runa e specializzazione critica attive sull'armamento scelto» (visto sul Campione).
- **FL-7 (bassa):** pannello Difficoltà del GM: a 375 «Moderato» si spezza in «Moderat / o»; «QAO2 pericolo B … Non è contata» (femminile per un pericolo); «Budget per 1 personaggi».
- **FL-8 (bassa):** stampa, pagina incantesimi: la nota «Bacchetta Magica (Incantesimo di 1° Rango)» è troncata (113 px su 158).
- **FL-9 (bassa):** suggerimento del Berretto del Trovatore in italiano con «Hypnotize» e «Prismatic Spray».
- **FL-10 (bassa):** browser degli incantesimi (rituali) a 375: il distintivo «Rango 1» esce dal bordo destro.
- **FL-11 (bassa):** Forma Angelica: tra i tratti «Empyrean» in inglese.
- **FL-12 (bassa):** testo libero della Conoscenza: «Scuola di Prova» si legge «Scuola Di Prova».
- **FL-13 (bassa):** finestra delle abilità bonus di INT: «Guadagni 1 abilità addestrate».
- **FL-14 (gravità da stabilire, da verificare sui manuali):** il Fuoco dell'Alchimista (Inferiore) accetta la runa colpo potente, guadagna un dado («2d8») e non mostra la nota «Nessun effetto». La nota compare sull'Ankylostar.
- **FL-15 (bassa):** in «Sfoglia talenti» la rarità si vede «Non Comune»: il testo è «Non comune», la maiuscola la mette il CSS (`text-transform: capitalize`).

## Note alle righe

- **T4:** l'etichetta «Runa Colpo Potente» sta in `damageBreakdown.ts`. Il componente che scrive quelle voci, `DamageBreakdown.tsx`, con una ricerca non risulta importato da nessun'altra schermata: non ho trovato dove l'utente possa leggerla.
- **Disconnetti (regola del cloud):** per U1 ho scollegato il giocatore con «Disconnetti». In `gmSession.ts` (`leaveSession`) scrive solo `connected: false` nel documento del membro; non cancella niente.
- **O3:** il testo della capacità «Tossina Decomponente» è italiano. Nella riga del danno dell'attacco resta «più decomposing toxin»; l'archivio avverte che i Colpi restano in inglese.
- **Secondo passaggio:** prima della PR ho rifatto le prove deboli (B3, B4, E3, H2, I4, I5, J5, J8, K8, P1, T7). Ha corretto due miei esiti: a 375 anche «Fioriture della Selva…» è troncato (prima l'avevo dato per buono) e il catalogo dei talenti di I4 era quello sbagliato.
- **M, famiglio ed eidolon:** le schede vengono dalle fixture con il tipo dell'eidolon cambiato nei dati (per l'Angelo l'intestazione del telefono dice ancora «Eidolon Bestia», per questo motivo).
- **F1-F3:** alle schede costruite ho dovuto aggiungere lo stato dello scudo e i dati dell'armatura che di norma scrive il comando «Equipaggia». Senza, l'intestazione mostrava una CA diversa da quella delle opzioni: era un effetto dei miei dati.
- **U2-U3:** la striscia dice «10 PE» invece dei «20 PE» dell'esempio: l'incontro di prova è diverso.

## Dati di prova creati (da cancellare a cura dell'utente)

- **Account del 5182: 51 personaggi** con il nome che comincia per «QAO2 » (letti dal cloud: 51; gli altri sono solo Shamal Whitecloud, Horatio e Taren Voss): A cineta, A stregone, B campione, B esemplare, D psico, D strega, F goblin, F spadaccino, F torre, G draconico, G ratto, G tana, G virtuoso, H animista, H mago, H monaco, H taumaturgo, I campione18, I inventore, I strega, J barbaro, J bardo, J chierico, J costrutto, J druido, J guardiano, J magus, J monaco, J psichico, J tauded, K bonusint, K int, K int2, K linked, K mago20, K sovrapposta, M angelo, M evocatore, M fantasma, M lupo, M shrink, N forme, O mago, P psiarch, R focus, S arte, S concordanza, S destino, S studente, T rune, cloud vecchia. Dentro «D strega» ci sono i famigli di prova «QAO2 Tito» e «QAO2 Raggio»; dentro «M lupo» il compagno «QAO2 Zanna».
- **Pacchetto personalizzato del 5182:** l'incantesimo «QAO2 incantesimo metri», aggiunto allo stregone di prova. Il pacchetto sta nel browser; la definizione dell'incantesimo viaggia con la scheda che lo usa. Nel buff dello stregone e del cineta c'è «QAO2 mira».
- **Account GM (5181):** creatura salvata «QAO2 creatura dal nome piuttosto lungo per la tendina» (nome inglese «QAO2 creature»). È l'unica creatura attiva nel cloud; personaggi: 0.
- **Sessioni:** nessuna nuova. La sessione di prova già esistente `901015FF` è stata riaperta, usata e richiusa (`closed: true` letto dal server a fine giro). Nel suo elenco il PG «QA-K Mago» risulta ora «QAO2 cloud vecchia». I due pericoli «QAO2 pericolo A» e «B» restano solo sul dispositivo.
- Non ho cancellato personaggi, creature o sessioni. Nelle schede di prova ho tolto solo alcune voci create per le prove stesse (armi, un'armatura, l'avviso di un'abilità inventata).

## Non verificato

- Le righe elencate in «Esito» come non provate, in tutto o in una larghezza.
- 2O.3 con una creatura salvata **prima** del fix: non ne esiste una.
- La scheda «vecchia» del cloud è ricostruita (vedi «Metodo del cloud»), non salvata da una versione precedente dell'app.
- Stampa: controllata dal testo e dall'aspetto della pagina `/print`, non su carta né in PDF.
- Colori dei dadi 3D: non c'è un termine di confronto con prima.
- Origine di tutti i FL e dei DIF.
- Console e rete non controllate in modo sistematico.

## Nota di lavoro

Durante la compilazione ho usato una volta uno script Node per scrivere il report: contro la regola «i file del repo si modificano solo con Edit/Write». Non ha compilato le righe e ha sovrascritto solo il titolo, poi ripristinato con Edit (controllato con `git diff`). Il commit `8e581249e` ha un messaggio che parla di righe del cloud che in quel punto non c'erano ancora.

## Secondo giro

Solo i difetti corretti dal lotto 2U (`docs/report/fix-2u-qa.md`, PR #401). Base `origin/lavoro/migliorie-6` a `a22004ce6`; dati rigenerati, 5181 e 5182 riavviati, login validi su entrambi.

**Dove ho provato.** Dopo il primo giro i 51 personaggi «QAO2» sono stati cancellati, con conferma diretta dell'utente: l'elenco in «Dati di prova creati» per il 5182 non è più attuale (creatura del 5181 e incantesimo del pacchetto: non toccati). Per non crearne altri nel cloud ho provato su `http://127.0.0.1:5182`: stesso server, origine diversa, **senza accesso**. Ho ricostruito lì uno stregone e un bardo di prova, poi ho tolto quelle schede dal browser. A fine giro, letto dal server sul 5182: 3 personaggi (Shamal Whitecloud, Horatio, Taren Voss) con `updatedAt` invariato, 231 lapidi come all'inizio. Nessun difetto di questo giro dipende dall'accesso.

| Id | Righe | 1440×900 | 375×812 |
|---|---|---|---|
| DIF-1 | A2 | **OK**: primo tasto 119×48, «Attacco incantesimo (+11)» intero | OK: tasto 308×44, testo intero |
| DIF-2 | A1 | OK: blocco −5/−10 accanto al primo tasto, come prima | **OK**: primo tasto su tutta la riga, nessuna cella vuota accanto; poi blocco e quattro tasti a coppie |
| DIF-3 | E1 | **OK**: le quattro righe vanno a capo senza tagli (cella 220 px, alta 33-50); «Attacco incantesimo +7 · CD incantesimo 17» e le CD 37 e 35 si leggono | OK: schede a capo, numeri interi |
| DIF-4 | I2 | OK: tratti sulla riga del nome, nessun taglio nei 50 elementi caricati | **OK**: tra i 50 elementi caricati nessuna parola spezzata; «Confondere» intero, tratti sotto |
| DIF-5 | P1, T7 | OK: righe alte 56 (passo 64); i due nomi di divinità e le rune cercate sono interi | **OK**: «Fioriture della Selva che si Espande», «Srikalis, Sritaming e Sribaril», Potenziamento dell'Arma e dell'Armatura (da +1 a +4), Colpo Potente e Resiliente (con le varianti, mitiche comprese) interi, etichette sotto |
| FL-4 | Sfoglia | **OK**: Torcia «0,01 mo», «L» | **OK**: Torcia «0,01 mo», «L»; visti anche Spada Lunga «1 mo» / «1», Zaino «0,1 mo» / «-», Armatura a Piastre degli Abissi «6500 mo» / «4» |

**Esito: nessun difetto rimasto nelle sei correzioni.**

**Intorno alle correzioni:**
- Finestra dei dadi, spada lunga: sei tasti in una riga a 1440 (alti 28) e in 2 colonne a 375 (alti 44), senza tagli. A 375 «Palla di Fuoco» (senza attacco) ha due tasti da 44 px.
- A 1440 le righe incantesimo senza oggetto restano su una riga (nome alto 20 px); a 375 le schede di quegli incantesimi non hanno nomi tagliati.
- Stampa (`/print`, guardata a 1440): le righe degli incantesimi da oggetti sono intere (per esempio «Attenuatore del Portale · Attacco +7 · CD 17») e nessuna delle 4 pagine sborda. La nota «Bacchetta Magica (Incantesimo di 1° Rango)» a destra è ancora troncata (113 px su 158): è FL-8, che 2U non tocca.
- Sfoglia a 375, scorrendo una **parte** di ogni lista (non fino in fondo): Equipaggiamento 118 righe, Azioni 123, Condizioni 38 su 43, Talenti 144, Incantesimi 149, Retaggi 207 su 357, Divinità 311 su 483. Nessun titolo tagliato o spezzato, niente fuori riga; righe alte 84 con passo 92. «Cambiare Tradizione della Focalizzazione» intero.
- Sfoglia a 1440: scorse 42 divinità, righe alte 56 con passo 64, nessun taglio.

**FL-4 nella ricerca rapida del GM** (5181, con accesso, `/gm/monsters`, finestra larga 1024; senza aprire né creare sessioni): per «Torcia» il dettaglio mostra «0,01 mo» e «L».

**Visto di nuovo, fuori da questi difetti:** il pannello «Aggiungi» del Polimata esoterico lascia leggere la finestra sotto, a 1440 e a 375. È già nel «Fuori lista» di `fix-2u-qa.md` (media secondo quel report).

**Non verificato in questo giro:** larghezze diverse da 1440 e 375, salvo la ricerca rapida del GM (comprese le righe con oggetto tra 768 e 1439 px); la stampa su carta o PDF; il Bigino del GM, che per 2U usa lo stesso dettaglio di FL-4; le liste di Stirpi, Classi e Background; l'inglese. La console del pannello, letta a fine giro, non mostrava errori nei messaggi conservati (i più vecchi erano già scartati).

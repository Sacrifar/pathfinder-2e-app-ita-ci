# Fix QA n242: parte testi

Branch `claude/fix-qa-n242-testi`, da `origin/lavoro/migliorie-6` (aad40d055). Fonte: `docs/report/qa-n242.md` (branch `claude/qa-creature-n234`).

## Esito per punto

| # | Punto del QA | Esito |
|---|---|---|
| 1 | Tratti di allineamento dentro i testi tradotti delle capacità | Corretto in 18 testi di 12 file; guardia nuova con autotest; ricette di l01 e l04 corrette |
| 2 | Nota inglese di Drusilla «+19 to Impersonate…» e altre note «+N to» | Corretta; trovate e tradotte 116 note distinte (180 occorrenze), ne restano 0 |
| 3 | FL6 Ankylostar: «anchilostella» diverso dal nome in app | Allineato a «Ankylostar» |
| 4 | FL9 Voidworm Ouroboros | Le capacità erano già tutte in italiano sullo stato attuale (il QA girava su una base senza l64-l66); tradotto «voidworm» rimasto in Cambiare Forma; nome aggiunto: «Verme del Vuoto Uroboro» |
| 5 | FL4 nomi di creatura in inglese | 867 chiavi nuove (i 6 del QA compresi); ne restano 2.697 da dare a un lotto apposta (misura sotto) |

## 1. Tratti di allineamento

Nel Remaster non ci sono tratti di allineamento. Le liste di tratti fra parentesi all'inizio dei testi tradotti ne avevano ancora qualcuno. Li ho tolti e ho lasciato prosa, Sacro ed Empio.

| File | Riga | Lista ora |
|---|---|---|
| creatures-evoc-texts/e01 | 167 | (Concentrazione, Divino, Fortuna) |
| creatures-evoc-texts/e09 | 13 | (Uditivo, Divino, Sacro, Incapacitazione); corretto anche «Incapacitante» |
| creatures-tranche-texts/l02 | 59 | (Aura, Divino, Guarigione) |
| l02 | 61 | (Divino, Guarigione) (Bastion Archon) |
| l02 | 64 | (Divino, Sacro, Incapacitazione, Luce) |
| l02 | 100 | (Aura, Divino) |
| l03 | 85 | (Morte, Divino, Fuoco) |
| l04 | 61 | (Divino) (Bone Ship) |
| l06 | 141 | (Divino) |
| l07 | 12 | (Malattia, Divino) |
| l07 | 51 | (Concentrazione, Divino) |
| l08 | 47 | (Concentrazione, Divino) |
| l21 | 64 | (Arcano, Fuoco, Luce) |
| l28 | 106 | (Uditivo, Divino) |
| l28 | 107 | (Concentrazione, Divino) |
| l28 | 109 | (Maledizione, Divino) |
| l37 | 146 | (Aura, Divino) |
| l42 | 55 | (Instabile) |

Restano di proposito:
- «Manipolare la Fortuna (Buona)» in l05:44, l42:146 e l46:99. È il nome di un'opzione, non un tratto.
- La prosa del tipo «una creatura buona…».

Guardia nuova in `creatureTextIssues` ([creatureTextGuards.ts](../../src/utils/creatureTextGuards.ts)). Scatta su una lista fra parentesi con queste due caratteristiche:
- è fatta solo di parole con l'iniziale maiuscola;
- contiene Buono, Malvagio, Legale, Caotico o Neutrale.

La guardia vale per tutti i file `creatures-*-texts`. Autotest in [creatureTextGuards.test.ts](../../src/utils/creatureTextGuards.test.ts):
- 6 liste sbagliate che la guardia deve prendere;
- 5 casi buoni che deve lasciar passare: (Divino), (Empio), prosa, «Manipolare la Fortuna (Buona)», «(o caotici)».

Ricette corrette nei report:
- `docs/report/tranche2-l01-l03.md`, Bastion Archon: «(Divino, Guarigione) Se l'arconte bastione…»;
- `docs/report/tranche2-l04-l06.md`, Zuishin: «(Divino) Qualsiasi arma…».

## 2. Note delle abilità in inglese

Il caso del QA: Drusilla mostrava «Inganno +15 (+19 to Impersonate a human version of themselves)».

Le note passano da `SKILL_NOTES_IT` in [monsterRowsIt.ts](../../src/utils/monsterRowsIt.ts). Una scansione di tutte le righe delle abilità dell'archivio, prima della correzione, ha trovato:
- 116 note distinte senza resa;
- 180 occorrenze in tutto.

Le ho tradotte tutte, usando i nomi d'azione di translations.ts. Esempi:
- «a Fabbricare trappole e trappole artigianali»;
- «a Disarmare, Afferrare o evitare di essere disarmato»;
- «a Demoralizzare con Affondo Minaccioso»;
- «in forma animale».

Ho aggiunto anche la nota di conoscenza `'+13 for visual arts'` dell'Artista Sconsolato in `LORE_NOTES_IT`.

Dopo la correzione la scansione trova 0 note in inglese. Test nuovo: [creatureQaN242.test.ts](../../src/utils/creatureQaN242.test.ts) (Drusilla, Disarmare/Afferrare, demoni, trappole, forma animale, nota di conoscenza).

## 3. Ankylostar

`equipment-combat.it.json:774` (ZuyzSxmg4QdnZqLy): «l'<em>anchilostella</em>» è diventato «l'<em>Ankylostar</em>», il nome con cui l'arma compare in app.

## 4. Voidworm Ouroboros

Il QA girava su a641d342a, una base senza l64-l66 (unite dopo, in af90984db / 0e2a91d0b). Sullo stato attuale tutte e 7 le capacità sono in italiano. Fonti:
- Cambiare Forma: lotto-1;
- Senso dell'Entropia e Anatomia Proteiforme: lotto-1, lotto-2, t02;
- Frusta Confondente e Dividersi: l66 #90-91.

La tranche 2 quindi non l'ha saltato.

Altre correzioni e verifiche:
- In Cambiare Forma (lotto-1:4078) «Il voidworm assume» è diventato «Il verme del vuoto assume».
- «Effetto: Anatomia Proteiforme» in coda al testo è come per gli altri proteani: non l'ho cambiato.
- Il nome mancava nella tabella. Ho aggiunto «Voidworm Ouroboros» = «Verme del Vuoto Uroboro», la resa approvata nel report l64-l66 (riga 51).

## 5. Nomi delle creature in inglese

**Misura prima.** L'indice ha 6.121 voci. Di queste:
- 3.562 nomi base erano senza resa e non erano fra quelli lasciati in originale, per 3.971 voci;
- i pacchetti più grandi erano pathfinder-npc-core (258), pfs-season-6 (181), kingmaker (178) e agents-of-edgewatch (138).

Siccome erano migliaia, ho seguito la regola del brief: ho tradotto quelli elencati e quelli delle righe «Tranche 2» del glossario.

**Fonte dei nomi.** Ho letto le coppie «English = **italiano**» delle righe «Tranche 2» di `docs/GLOSSARIO-IT.md` e dei loro sotto-punti, più «Fuori lista del QA n241» e «Uniformazioni». Ho incrociato le coppie con i nomi mancanti: 983 corrispondenze. Le ho portate in Title Case come il resto della tabella. I titoli «The X» tengono l'articolo maiuscolo: «Il Sabotatore», «La Custode», «L'Asceso».

Ho aggiunto tre nomi a mano, presi dai testi tradotti della tranche 2: Thunderbird = Uccello del Tuono, Kobold Trapper = Trappoliere Coboldo, Charlatan = Ciarlatano.

**Chiavi nuove in `creatures-summon.json` `names`: 867.** Il conto è fatto confrontando le chiavi con `origin/lavoro/migliorie-6`: erano 1.165, ora sono 2.032, nessuna tolta o cambiata. Le 867 sono:
- 865 dal glossario e dai testi (blocco generato, compresa «Elite Duergar Taskmaster»);
- Voidworm Ouroboros, nel primo commit;
- Ouroboros = «Uroboro», aggiunta nella revisione.

Nel primo commit erano 866 chiavi nuove, non 865: la revisione contava il blocco senza Voidworm Ouroboros. I sei del QA:

| Inglese | Italiano |
|---|---|
| Charlatan | Ciarlatano |
| Warmonger | Guerrafondaio |
| Thunderbird | Uccello del Tuono |
| Bone Ship | Nave d'Ossa |
| Big Boss Goblin | Gran Capo Goblin |
| Kobold Trapper | Trappoliere Coboldo |

«Duergar Taskmaster» esiste nell'archivio solo come «Elite Duergar Taskmaster». La guardia della tabella vuole nomi presenti nell'archivio, quindi la chiave è «Elite Duergar Taskmaster» = «Sorvegliante Duergar Élite».

**Scartati: 121.** La lista completa è stata generata da `costruisci-nomi.mjs` nello scratchpad. Motivi:
- **113: la resa del glossario è più corta del nome.** Il glossario dà spesso solo la parte comune, per esempio Ice Golem = «di ghiaccio», Star Archon = «stellare», Sea Devil Baron = «barone», Orc Hunter = «cacciatore». Prenderla come nome perderebbe parole. Questi vanno al lotto dei nomi.
- **7: resa sbagliata o parziale, viste a mano.** Logger = «Taglialegna Odioso», Mercenary = «Mercenario della Lama», Ulfen Bodyguard, Pathfinder Field Agent, Hryngar Forgepriest, The Behemoth, The Sculptor.
- **1: conflitto.** The Caretaker avrebbe la stessa resa di The Warden («Il Guardiano»).

**Resto per un lotto apposta: 2.698 nomi base**, per 3.046 voci dell'indice. Pacchetti più grandi:

| Pacchetto | Nomi senza resa |
|---|---|
| pfs-season-6-bestiary | 157 |
| kingmaker-bestiary | 143 |
| pfs-season-5-bestiary | 123 |
| pfs-season-4-bestiary | 113 |
| pfs-season-3-bestiary | 113 |
| agents-of-edgewatch-bestiary | 111 |
| strength-of-thousands-bestiary | 103 |
| extinction-curse-bestiary | 95 |
| pfs-season-2-bestiary | 94 |
| blood-lords-bestiary | 86 |
| pfs-season-1-bestiary | 85 |
| fists-of-the-ruby-phoenix-bestiary | 83 |
| pathfinder-npc-core | 78 |
| pathfinder-bestiary-3 | 75 |
| stolen-fate-bestiary | 74 |
| pathfinder-bestiary-2 | 66 |
| abomination-vaults-bestiary | 65 |

Per misurare: `creatureNameIt(nome) === nome` e nome non in `creatures-original.json`, raggruppato per nome base senza qualificatori e senza Weak/Elite.

## Revisione della PR: 3 basse e un fuori PR

- **B1, «Male» e forme flesse.**
  - La guardia ora riconosce anche Male e Bene in ogni lista.
  - Riconosce anche le forme femminili e plurali (Buona/Buoni/Buone, Malvagia/Malvagi/Malvagie, Legali, Caotica/Caotici/Caotiche, Neutrali), ma solo nelle liste di almeno due voci: così «Manipolare la Fortuna (Buona)» resta buona.
  - «Legge» non è nella guardia, per non segnalare «Conoscenza (Legge)».
  - Corretta la Sacrilegious Aura in e07:76 e in e10:134: «(Aura, Divino, Male)» → «(Aura, Divino)».
  - Autotest: aggiunti 5 casi da segnalare: «(Aura, Divino, Male)», «(Bene, Divino)», «(Divino, Malvagia)», «(Buona, Divino)», «(Caotici, Divino)». Aggiunti anche 2 casi da lasciar passare: «Conoscenza (Legge)» e «(Malvagia)» da sola.
- **B2, tre note.**
  - shoving with maul = «a Spingere con un maglio».
  - to spout prophecy = «per declamare profezie».
  - La nota «for checks to Recall Knoweldge» era già «per le prove per Ricordare Conoscenza». Nei dati la chiave ha il refuso «knoweldge», che la chiave deve ripetere.
- **B3, Toady = «Leccapiedi».** «Tirapiedi» coincideva con il tratto minion. Ho cambiato la voce della tabella e il glossario (riga Tranche 2 l13-l15). Ho cambiato anche i 4 testi di l14 (#146-149), che chiamavano la creatura «il tirapiedi».
- **Uroboro (fuori PR).** Allineato tutto su «Uroboro»:
  - il talento «Ode to Ouroboros»: «Ode a Ouroboros» → «Ode all'Uroboro», come l'incantesimo;
  - la creatura Ouroboros: nome «Uroboro» nella tabella;
  - nei testi di l05 (#132-138), «ouroboros» → «uroboro»;
  - la ricetta 7 di `tranche2-l04-l06.md`.

## Comandi eseguiti

- `npx vitest run --poolOptions.forks.maxForks=2` su 15 file mirati: verdi tutti, 167 test. I file: creatureTextGuards, creatureTextEffettiIt, glossarioVietati, nomiDuplicati, descrizioniInglesiConNomeIt, scansioneIt, creatureNames.unique, creatureNamesFl, creatureOriginal, summonLocalization, summonTexts, creatureQaN242, monsterTextIt, monsterRowsIt e monsterTextItScan.
  - Al primo giro summonLocalization è fallito su «Duergar Taskmaster» (vedi sopra). Dopo la correzione summonLocalization, creatureNames.unique e nomiDuplicati sono verdi (41 test).
- `npx vitest run --config vitest.isolated.config.ts bestiaryTexts.orphans summonTexts.orphans`: verdi, 3 test.
- `npx vitest run --config vitest.isolated.config.ts monsterRowsItScan`: verdi, 2 test.
- `npx eslint` sui 4 file TS toccati: pulito.
- `JSON.parse` di creatures-summon.json: valido, 2.031 nomi (2.032 dopo la revisione).

- Revisione: 12 file mirati verdi (139 test), tra cui creatureTextGuards, summonLocalization, nomiDuplicati, glossarioVietati e creatureN1.
- `npm run test:guardie -- --skip-audit`: tutto verde in 242 s.
  - Corsa principale: 72 file, 4.326 test passati e 30 saltati.
  - Corsa dei test isolati: verde.

## Non verificato

- L'audit degli effetti dentro `test:guardie`: saltato (`--skip-audit`), su indicazione del coordinatore.
- Suite completa, `tsc -b` e build: non lanciati, vanno in CI o al coordinatore.
- Browser: nessuna verifica.

## Da ricontrollare nel browser

1. **Bone Ship.** GM → Archivio creature → cerca «Nave d'Ossa» → apri la scheda.
   - Atteso: il nome è «Nave d'Ossa» e la capacità divina comincia con «(Divino) La nave d'ossa…», senza «Malvagio».
2. **Bastion Archon.** GM → Archivio → cerca «arconte bastione» (o «Bastion Archon») → capacità di guarigione.
   - Atteso: «(Divino, Guarigione) Se l'arconte bastione…», senza «Buono».
3. **Drusilla.** GM → Archivio → cerca «Drusilla» → riga Abilità.
   - Atteso: «Inganno +15 (+19 a Impersonare una versione umana di sé)», niente «to Impersonate».
4. **Ankylostar.** Sfoglia → Equipaggiamento → cerca «Ankylostar» → apri la descrizione.
   - Atteso: «l'*Ankylostar*», mai «anchilostella».
5. **Voidworm Ouroboros.** GM → Archivio → cerca «Uroboro».
   - Atteso: nome «Verme del Vuoto Uroboro» e tutte e 7 le capacità in italiano.
   - In Cambiare Forma: «Il verme del vuoto assume», senza «voidworm».
6. **Nomi nell'archivio del GM.** Cerca in italiano e controlla il nome sulla riga e nella scheda: «Ciarlatano», «Guerrafondaio», «Uccello del Tuono», «Gran Capo Goblin», «Trappoliere Coboldo», «Sorvegliante Duergar Élite».
   - Atteso: il nome italiano compare in lista e in scheda; con lingua EN resta il nome inglese.
7. **Larghezza 375.** Ripeti 1 e 6 a 375 px.
   - Atteso: i nomi lunghi nuovi («Tessitore di Incantesimi Draconico Coboldo», «Gigante del Fuoco della Tempesta del Drago») vanno a capo senza uscire dalla riga.

PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/519

# Revisione #509: tranche 2, lotti l49-l51 dei testi delle creature (claude/tranche2-l49-l51)

Revisione su `bcecbac05` e poi sul commit successivo **`e47bcedd1`**, trovato dopo il fetch. Questo commit:
- unisce la base `672cba07d`;
- traduce i titoli dei PNG;
- aggiunge la riga «Tranche 2 l49-l51» al glossario.

Il diff contro la base tocca:
- 3 JSON nuovi (`creatures-tranche-texts/l49-l51.it.json`, 123 + 137 + 144 = 404 voci);
- `effectNamesIt.ts` (+8 voci);
- il glossario (+1 riga);
- il report.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r509/`, nello scratchpad.

- **Campione di fedeltà: 30 voci,** una ogni 14 per lotto, più le voci richieste: l49 #57, #95, #111; l50 #9, #44, #48; l51 #143.
- **Su tutte le voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - guardia della #500 con `r500/scan.mjs`;
  - controlli mirati con `r505/chk.mjs`;
  - chiavi doppie con `r508/dup.mjs`;
  - confronto con gli scheletri;
  - parole inglesi rimaste.

## Esito: 0 alte, 0 medie, 0 basse

## Richieste del coordinatore

### Le 8 voci nuove di `effectNamesIt`: vanno bene
- Ognuna compare **una sola volta** nel file: nessuna chiave doppia nell'oggetto.
- Ognuna coincide con il nome della capacità già in app (un solo `nameIt` per chiave):
  - Soffio Maledetto del Diavolo;
  - Aura Inquieta;
  - Maledizione del Cavaliere Tombale (glossario T10-T12);
  - Assorbire la Scossa;
  - Aura Esasperante;
  - Urlo di Disperazione;
  - Fumo Aderente;
  - Vulnerabilità alle Emozioni.
- Nei testi, la coda «Effetto: …» usa lo stesso nome (`eff.mjs`: tutte OK).
- Le altre due code che `eff.mjs` segnala sono voci già presenti in app, non in questa PR, e combaciano:
  - Drain Life = Prosciugare la Vita (l50 #114, la capacità della creatura);
  - Divine Aegis = Egida Divina (l51 #55).

### «recupera N Punti Ferita» al posto di «N Punti Ferita di guarigione»: va bene come scelta libera
- **Regola:** «healing Hit Points» non è un termine diverso dal recupero normale di PF. Indica solo che sono PF recuperati, non temporanei. «Recupera N Punti Ferita» dice la stessa cosa, si legge meglio e non perde nessun effetto di gioco.
- **Il tratto Guarigione resta dove c'è:** l50 #48 e l51 #11, #27.
- **In app le due forme convivono già** e nessuna riga del glossario le regola:
  - «recupera/recuperando N Punti Ferita»: 111 occorrenze;
  - «Punti Ferita di guarigione»: 70;
  - «PF di guarigione»: 37.
- **Voci controllate** (le 6 della PR): l49 #57, #95, #111 (dove si legge «guarendola di 10d6 Punti Ferita»); l50 #9, #48; l51 #143. Dadi e soggetti sono giusti.
- **Consiglio, facoltativo:** una mezza riga nel glossario, «healing Hit Points: va bene "recupera N Punti Ferita"; "Punti Ferita di guarigione" resta valido nei lotti già consegnati». Serve a evitare che le revisioni future lo segnalino come incoerenza.

### Gloaming Arbor (l50 #44): resa consigliata «in originale»
**Va lasciato in originale: c'è già una decisione dell'utente.**
- `GLOSSARIO-IT.md:159`, la riga dei testi delle evocazioni E1-E10, ha 84 termini approvati dall'utente il 2026-12-04 in blocco. Dice: «Gloaming Arbor, crysmal, oni, leiomano, kaseshi restano in originale».
- Anche `docs/report/termini-evocazioni-e.md:78` lo dà in originale «come negli oggetti».
- Questa decisione è successiva alla regola generale dei luoghi (riga 11, 2026-12-02) ed è specifica. Per questo vince lei.

**Dove si usa già così:**
- `equipment.it.json:7757` (amuleto del passaggio);
- `equipment.it.json:9753` (luce del paradiso, 2 volte);
- `creatures-evoc-texts/e05.it.json:62` (folletto della guardia).

Tradurlo ora vorrebbe dire cambiare 4 punti già approvati, per un nome che compare in un'avventura sola.

**Da fare nella PR:**
- la frase in coda alla riga del glossario, «Gloaming Arbor resta in originale in attesa della decisione del coordinatore», può diventare «Gloaming Arbor in originale (come in `GLOSSARIO-IT.md` riga E1-E10)»;
- l50 #44 non cambia.

**Nota, non un rilievo:** l'articolo oscilla in app. l50 #44 dice «di Gloaming Arbor», `e05` dice «nel Gloaming Arbor», gli oggetti usano tutte e due le forme. Va bene così, perché il nome è usato come proprio.

## Ricontrollo di `e47bcedd1` (titoli dei PNG e glossario)
- **Titoli tradotti:**
  - Red Bishop = **il Vescovo Rosso** (l49 #72, #92-95);
  - Bee-Man = **l'Uomo-Ape** (l50 #33-37);
  - Old Thornbarker = **il Vecchio Scorzaspina** (l50 #132-134);
  - Final Herald = **l'Araldo Finale** (l51 #83-87);
  - Ashen Man = **l'Uomo di Cenere** (l51 #84-85).
- **Nessun residuo:** nei campi `it` dei tre lotti non resta nessuna di queste forme inglesi. Resta solo Gloaming Arbor, che è voluto.
- **Coerenza con i lotti precedenti:** «Araldo Finale», «Uomo-Ape» e «Uomo di Cenere» c'erano già. «Red Bishop» in `l05` sta solo nel campo `creatures` (inglese), quindi non c'è incoerenza.
- **Riga del glossario:** coincide con le tabelle del report e con i testi (nomi, luoghi, effetti).
- **Dopo il commit, rilanciati sui lotti nuovi:**
  - guardia della #500: 0 / 0 / 0;
  - `dup.mjs`: 0 chiavi doppie su 80 file `creatures-*-texts`.

## Altri controlli
- **Scheletri:** l49 123/123, l50 137/137, l51 144/144. Gli `en` sono identici e nella stessa posizione, e nessuna voce è vuota.
- **Conflitti:**
  - con la base (`672cba07d`, già unita nel branch): 0;
  - con la #508 (l43-l45): 0;
  - **con la #507 (l46-l48): conflitto solo in `GLOSSARIO-IT.md`.** Tutte e due le PR aggiungono una riga «Tranche 2» nello stesso punto. Si risolve tenendo tutte e due le righe, come per la #505.
  - Per completezza: `claude/tranche2-l07-l09` va in conflitto su `effectNamesIt.ts` già con la base, quindi non dipende da questa PR.
- **Regole del brief comune:**
  - guardia della #500: 0 Esibizione, 0 Intimidazione, 0 «Conoscenza della X». Le Conoscenze sono tra parentesi: Vaticinio, Dimensione del Tempo;
  - Requisiti al plurale;
  - rango per gli incantesimi e livello per creature e oggetti (`chk.mjs`: tutti nel senso giusto);
  - bleed persistente solo dove l'inglese dice persistent: l49 #121, l50 #54, #64, #86, #126; l51 #97, #126;
  - Furto al posto di Latrocinio (l51 #112).
- **Incantesimi legacy → Remaster:**
  - Corpo Sano (restore senses, l49 #73);
  - Cavalcatura Meravigliosa (phantom steed, l49 #100, come in `t08` e `t11`);
  - Trasferire (dimension door, l50 #48);
  - Parlare con le Pietre (Speak with Stones, l50 #3).
  - Restaurazione (l49 #95) è il `nameIt` in app.
- **Pre-Remaster tradotto fedelmente:** «creatura malvagia» (l49 #94) e la scuola «Ammaliamento» (l50 #84). Seguono il punto 13 del brief.

## Campione: fedeltà
Le 30 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (1,5, 3, 4,5, 6, 9, 18, 24 m; 10 miglia = 15 km, 13 miglia = 19,5 km, 5 miglia = 7,5 km).

Sono corretti anche:
- tiri salvezza «su …» e stadi di veleni e malattie;
- condizioni maiuscole e accordate: Confuso, Nauseata, Infiacchita/o, Accecata, Impreparate, Rallentata, Pietrificata, Afferrata, Disarmato, Maldestra, Prosciugato;
- azioni: Muoversi, Cercare, Intuire le Intenzioni, Creare un Diversivo, Mentire, Esibirsi, Richiedere, Sopravvivere, Scavare, Congedare, Colpo Reattivo;
- tratti: celato (subtle), Plasmaggio;
- «percezione dei pensieri», come in app.

## Note, non rilievi (fuori lotto o facoltative)
- **«Velocità di scalare» in l49 #14.** In app ci sono tutte e due le forme: «Velocità di scalata» 76 volte, «di scalare» 26. Nello stesso PR l50 usa «scalata». Uniformarla è facoltativo.
- **«Bacio Prosciugamente»** (Mind-Draining Kiss, `lotto-1.it.json:2205`, citato in l49 #51). È il dubbio 2 del delegato.
  - Si legge come un avverbio («prosciugamente»).
  - **Resa consigliata, fuori lotto:** «**Bacio che Prosciuga la Mente**». Va cambiato insieme a l49 #51.
- **«Omicidio Spettrale»** (Ghostly Murder, nome già in app). In inglese «murder» è anche lo stormo di corvi, e il testo infatti dice «stormo di corvi spettrali». La resa perde il gioco di parole.
  - **Facoltativo, fuori lotto:** «**Stormo Spettrale**».

## Non verificato
- Guardie e `test:guardie` non li ho eseguiti. Il report del delegato li dà verdi (454 s) sui tre commit dei lotti. Il report non dice se sono stati rilanciati dopo il merge della base e il commit `e47bcedd1`. I miei script, rilanciati dopo il commit, sono puliti.
- La guardia della #500 l'ho riprodotta con le sue regex.
- Nessuna prova nel browser.
- Le circa 370 voci fuori dal campione le ho controllate solo con i pattern e gli script.

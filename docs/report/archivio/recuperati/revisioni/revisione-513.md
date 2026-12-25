# Revisione #513: tranche 2, lotti l58-l60 dei testi delle creature (claude/tranche2-l58-l60)

Revisione su `77ac5bb95` (base `a641d342a`) e poi sul commit successivo `f6d1f7995`, che aggiunge 6 voci a `effectNamesIt.ts` e aggiorna il report. Il diff contro `origin/lavoro/migliorie-6` tocca:
- 3 JSON nuovi (`creatures-tranche-texts/l58-l60.it.json`, 159 + 120 + 128 = 407 voci);
- `effectNamesIt.ts` (+6 voci);
- il report.

Il glossario non cambia.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r513/`, nello scratchpad.

- **Campione di fedeltà: 28 voci,** una ogni 15 per lotto, più le voci richieste: l59 #10, #80, #87-90, #105, #108-116; l60 #29-32, #44-45, #53, #82, #91-92, #109, #113, #126.
- **Su tutte le voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - guardia della #500 con `r500/scan.mjs`;
  - controlli mirati con `r505/chk.mjs`;
  - chiavi doppie con `r508/dup.mjs` e `r510/effdup.mjs`;
  - confronto con gli scheletri;
  - tratti di allineamento.

## Esito: 0 alte, 0 medie, 1 bassa

## Rilievo

### B1: Prosperity Vault = «Cripta della Prosperità», ma la resa approvata è «Caveau della Prosperità»
- **Dove:** l59 #10, nel testo («come la Cripta della Prosperità in questa avventura») e nella tabella dei luoghi del report (riga 1).
- **Decisione già presa:** il glossario, alla riga 167 (fuori lista del QA n240, approvata dall'utente il 2026-12-05), dice «Prosperity Vault = **Caveau della Prosperità**».
- **In app:** il testo della creatura Lythazossa (`creatures-extra-texts/x04.it.json:27`) dice «si riforma … nel Caveau della Prosperità».
- **Perché non vale «Vault = cripta»:** la regola delle Abomination Vaults (Cripte dell'Abominio, Cripta Vuota) riguarda un altro complesso. Per questo luogo c'è già una resa sua.

**Correzione:** «**il Caveau della Prosperità**» in l59 #10 e nella tabella del report.

## Richieste del coordinatore

### I 5 luoghi tradotti
| Inglese | Resa della PR | Esito |
|---|---|---|
| Prosperity Vault | Cripta della Prosperità | **B1:** Caveau della Prosperità |
| Apocalypse Archive | Archivio dell'Apocalisse | ok, assente in app |
| Thinlands | Terre Sottili | ok, assente in app |
| Sevenarches | Sette Archi | ok, assente in app |
| Lower Vault (of Droskar's Crucible) | Cripta Inferiore (del Crogiolo di Droskar) | ok: Crogiolo di Droskar è già in app (3 volte), e per le Abomination Vaults vault = cripta |

- **Restano in originale:** Pol-Dhuraxilis, Pol-Sylirica, Missing Moment (7 volte in app, già così) e Spindlehorn. Vanno bene.

### Snowy Owl e Stone-Breasted Owl: vanno bene tutti e due
- **Snowy Owl** (PNG, l60 #91-92) = «**Civetta delle Nevi**».
  - È il nome italiano dell'uccello, *civetta delle nevi*, usato come nome proprio, maiuscolo e senza articolo.
  - È coerente con i PNG con un titolo per nome tradotti nella #509 e nella #512.
- **Stone-Breasted Owl** (creatura, l59 #105, #108) = «**gufo dal petto di pietra**», minuscolo e con l'articolo come i nomi comuni di creatura.
- **Nessun conflitto:** sono due cose diverse e hanno forme diverse (civetta / gufo, nome proprio / nome comune).

### «gelo nero» (Blackfrost): resta
- **La regola «cold = freddo»** vale per il **tipo di danno**. Lo dice il glossario, nella decisione dell'utente del 2026-11-20 sul danno cold. Infatti nei testi della PR i danni sono «danni da freddo», e il tratto è «(Freddo)».
- **Blackfrost è un nome proprio:** la sostanza o maledizione di Gatewalkers. In app c'è già:
  - «Blackfrost» = «**Gelo Nero**»;
  - Soffio di Gelo Nero;
  - Evasione del Gelo Nero;
  - Putrefazione del Gelo Nero;
  - la Balena del Gelo Nero.
- **È lo stesso caso** di Fiala di Gelo (Frost Vial) e del roc del gelo (#512).
- **Nella prosa** «il gelo nero» in minuscolo va bene, come nome comune della sostanza: guecubu / profeta / zombie / morto del gelo nero.

### Le 6 voci di `effectNamesIt` (commit `f6d1f7995`): vanno bene
- **Sono:**
  - Vernice Infeltrente;
  - Condividere le Difese;
  - Teste dell'Idra;
  - Ispirazione della Regina delle Naiadi;
  - Berretto Rosso Perduto;
  - Mutageno Attivo.
- **Combaciano con i testi:** ognuna coincide con la coda «Effetto: …» già nei testi (grep sui tre lotti).
- **Combaciano con i nomi già in app:**
  - con il `nameIt` della capacità dove c'è: Vernice Infeltrente, Condividere le Difese;
  - con la forma già in app: Teste dell'Idra (6 volte), Berretto Rosso Perduto (2).
- **Chiavi:** 218 chiavi, nessuna doppia. Il blocco è in coda, separato da quello della #512: `git merge-tree` dà 0 conflitti.

## Altri controlli
- **Scheletri:** l58 159/159, l59 120/120, l60 128/128. Gli `en` sono identici e nella stessa posizione, e nessuna voce è vuota.
- **Conflitti** (`git merge-tree`, anche dopo `f6d1f7995`): 0 con la base, con la #510 (l52-l54), con la #511 (l55-l57) e con la #512 (l61-l63).
- **Chiavi doppie** con gli 89 file `creatures-*-texts`: 0.
- **Regole del brief comune:**
  - guardia della #500: 0 / 0 / 0. Le Conoscenze sono tra parentesi: Vogorond, Jandelay, Navigazione, Meteorologia, Predizione del Futuro;
  - Requisiti al plurale;
  - rango per gli incantesimi;
  - Purificare Afflizione (l59 #90, l60 #29);
  - Riserva di Focalizzazione.
  - **Tratti di allineamento: nessuno.** «Divinità buona» (l60 #110) e «adotta lo stesso allineamento» (l60 #120) sono prosa pre-Remaster tradotta fedelmente.
- **Nomi già in app usati nei testi:**
  - Bastone della Potenza Arcana (Superiore);
  - Pietrificare;
  - Messaggio Onirico;
  - Corruzione (Blight, `spells.it.json`);
  - Inzuppare di Sangue;
  - Esplosione di Fuoco;
  - Progenie del Wight;
  - Prosciugare la Vita.
- **Falsi positivi di `pat.mjs`:**
  - «in piedi»;
  - «gelo nero»;
  - 500 piedi = 150 m;
  - «Percezione Tellurica (impreciso)», la forma più usata in app (11 contro 2).

## Campione: fedeltà
Le 28 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (3, 4,5, 6, 9, 36 m).

Sono corretti anche:
- condizioni maiuscole e accordate: Maldestro, Impreparato/e, Prona, Nauseata, Infiacchita, Spaventata, Stordito, Occultate;
- Punti Mitici e «Costo / Innesco / Effetto»;
- runa (Runa della Superbia, con i tratti tradotti);
- «recupera 200 Punti Ferita di guarigione», forma accettata nella #509.

## Note sui dubbi del delegato (fuori lotto, facoltative)
- **Dubbio 2, `nameIt` diversi dalle rese del glossario:** è consigliato allinearli in un lotto di uniformazione.
  - «Scheggia di Guerra» → **Frammento di Guerra**: il glossario ha warshard = frammento di guerra.
  - Linee ley → **linea ley**: è la forma del glossario e la più usata in app (17 «linea ley» contro 5 «Linea di Ley» e 3 «Linea di Forza»).
  - «Arma in Asta», «Concentrazione della Stirpe», «Occhialoni da Pedinamento»: da decidere sulla forma dell'oggetto o della regola in app.
- **Dubbio 3 (l59 #74):** «creatura non non morta» si legge male. Consigliato: «una creatura che non sia non morta».
- **Dubbio 4 (l60 #109):** «il berretto di lana di un berretto rosso» va bene, perché il glossario vuole «berretto rosso» per redcap. La ripetizione viene dall'inglese.
- **Dubbio 5:** Radiazioni, come in `traitLabel.ts`, va bene.

## Non verificato
- `test:guardie` non l'ho eseguito. Il report del delegato lo dà verde.
- La guardia della #500 l'ho riprodotta con le sue regex.
- Nessuna prova nel browser.
- Le circa 380 voci fuori dal campione le ho controllate solo con i pattern e gli script.

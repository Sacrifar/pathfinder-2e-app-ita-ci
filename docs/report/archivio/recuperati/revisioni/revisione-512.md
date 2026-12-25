# Revisione #512: tranche 2, lotti l61-l63 dei testi delle creature (claude/tranche2-l61-l63)

SHA `915171cdd`, sulla base `a641d342a`. Il diff contro `origin/lavoro/migliorie-6` tocca:
- 3 JSON nuovi (`creatures-tranche-texts/l61-l63.it.json`, 122 + 145 + 121 = 388 voci);
- `effectNamesIt.ts` (+4 voci);
- il report.

Il glossario non cambia.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r512/`, nello scratchpad.

- **Campione di fedeltà: 27 voci,** una ogni 14 per lotto, più le voci richieste: l62 #37, #61-62, #93, #107, #120-128, #144; l63 #29, #67-68, #71, #85, #88, #99, #112-114.
- **Su tutte le voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - guardia della #500 con `r500/scan.mjs`;
  - controlli mirati con `r505/chk.mjs`;
  - chiavi doppie con `r508/dup.mjs` e `r510/effdup.mjs`;
  - confronto con gli scheletri.

## Esito: 0 alte, 0 medie, 2 basse

## Rilievi

### B1: Alchemical Strike, il nome della capacità e la coda dell'effetto non coincidono
- **Cosa succede:** in l63 #88 la coda dice «Effetto: **Pugno Alchemico**» (voce nuova di `effectNamesIt`), ma il nome della capacità che la scheda mostra nell'intestazione resta «**Colpo Alchemico**» (`creatures-bestiary-texts/lotto-1.it.json:150`). Nella stessa scheda si leggerebbero due nomi per la stessa cosa.
- **Pugno Alchemico è la resa giusta:**
  - «Colpo Alchemico» è già il talento Alchemical Shot (`feats.it.json:114`), ed è per questo che `effectNamesIt.test` era rosso;
  - il manovale carica la bomba nei suoi attacchi di pugno.
- **Il delegato lo segnala** come «effetto collaterale da sistemare fuori da questo lotto».

**Correzione** (consigliata in questa PR, perché è una riga sola e completa la scelta fatta qui):
- in `lotto-1.it.json:150`, `"Alchemical Strike": "Pugno Alchemico"`.

### B2: tratto di allineamento «Malvagio» mostrato in tre voci di l63
- **Dove:** l63 #29 (Marked by Urgathoa, «(Divino, Malvagio)»), #67 (Cruel Performance) e #68 (Prayer of Oblivion).
- **Regola:** il glossario, alla riga 168 (QA n241), dice «I tratti di allineamento dei dati delle creature non si mostrano». La #508 li ha tolti.

**Correzione:**
- «(Divino)»;
- «(Occulto, Sonoro)»;
- «(Divino, Vuoto)».

Il resto del testo non cambia. «Una divinità non malvagia» (l61 #107) è prosa e resta.

## Richieste del coordinatore

### Le 4 voci di `effectNamesIt`: vanno bene, salvo B1
- **Grido di Comando e Recitazione Ispirata:** coincidono con il nome della capacità già in app (`lotto-1:694`, `lotto-1:1912`), e la coda «Effetto: …» nei testi è la stessa.
- **Esibizione Obbligata:** va bene, da tenere.
  - **È il nome già in uso** della capacità (`lotto-2:695`).
  - **La regola Intrattenere vale per l'abilità** Performance («prova di Intrattenere»), e in l63 #85 il testo la applica: «bonus di stato di +2 alle prove di Intrattenere», «un compito di Intrattenere».
  - **Nel nome**, invece, «Performance» è l'esibizione che il bersaglio è costretto a fare, cioè l'azione Perform = **Esibirsi**. Il testo dice infatti «deve Esibirsi per 1 azione». «Esibizione» è il sostantivo di quell'azione, quindi il nome è coerente.
  - **La guardia della #500** lo lascia passare: accetta «Esibizione» seguito da un nome maiuscolo.
- **Pugno Alchemico:** è la resa giusta; manca solo l'allineamento del nome (B1).
- **Chiavi doppie:** 0 su 216 chiavi.

### PNG titolati: tradotti bene
- **Rese:**
  - Mani Insanguinate (Bloody Hands);
  - il Custode delle Mantidi;
  - Zanna Santa;
  - Sciabola d'Argento;
  - la Prima Lama (The First Blade);
  - i Discepoli;
  - l'Amalgama;
  - il Behemoth (la parola italiana è la stessa);
  - lo Scultore.
- **Nessun residuo:** nei campi `it` non resta nessuna forma inglese di questi titoli. Nessuno era già in app in inglese.
- **Restano in originale, giusto:** Lord Nar (come Lord Guirden), Ioseff, Anitoli Nostraema, Erinyes Company.
- **Nota:** Graytusk (l63 #99) resta in originale come nome proprio. Se per la #510 si traduce Venomfist (Pugno Velenoso), per coerenza qui sarebbe «Zannagrigia». È facoltativo.

### Greatsword: «spadone»
- **L'arma in app è lo Spadone:**
  - `equipment.it.json:2373`, «Greatsword» = «Spadone»;
  - nei testi «spadone/i» compare 57 volte e «Spadone» 11, contro «spada a due mani» 6.
- **Il testo di l62 #61-62 e #128 va bene così.**
- **Seguito fuori lotto:** il nome della capacità `lotto-1.it.json:1634`, «Specializzazione Critica con la Spada a Due Mani», diventa → «**Specializzazione Critica con lo Spadone**».

### Temperbrand = Marchiotempra: va bene per tutti e due
- L'oggetto è già «Marchiotempra» (`equipment.it.json:5141`). Il PNG (l62 #120-124) porta lo stesso nome inglese, quindi lo stesso nome italiano tiene il collegamento.
- Il femminile («Marchiotempra subisce…, Rallentata») segue l'inglese «she».

## Altri controlli
- **Scheletri:** l61 122/122, l62 145/145, l63 121/121. Gli `en` sono identici e nella stessa posizione, e nessuna voce è vuota.
- **Conflitti** (`git merge-tree`): 0 con la base `a641d342a`, con la #510 (l52-l54) e con la #511 (l55-l57).
- **Chiavi doppie** con gli 89 file `creatures-*-texts`: 0.
- **Regole del brief comune:**
  - guardia della #500: 0 / 0 / 0;
  - Requisiti al plurale;
  - rango per gli incantesimi;
  - Percezione Tellurica.
  - Gli allarmi di `pat.mjs` sono falsi positivi: «roc del gelo» (Frost Roc, nome della creatura e non tipo di danno), «Fiala di Gelo», 500 piedi = 150 m, valori «–N» delle penalità.
- **Nomi già in app usati nei testi:**
  - Cerchio Vincolante;
  - Terreno Consacrato;
  - Benedire;
  - Guarigione;
  - Danno;
  - Bastone del Potere;
  - Giardinieri Grigi, come in `feats.it.json` (dubbio 3 del delegato: va bene).

## Campione: fedeltà
Le 27 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (6, 9, 18 m; 6 × 6 m).

Sono corretti anche:
- stadi della malattia (Bacio del Vargouille);
- condizioni maiuscole e accordate: Paralizzata, Priva di Sensi, Nauseata, Stupefatta, Spaventato, Stordito/a, Occultate, Infiacchita, Rallentato/a, Prosciugata, Afferrata, Trattenuta;
- azioni: Muoversi, Volare, Intuire le Intenzioni, Riprendere la Formazione;
- Plasmaggio;
- «danni senza tipo»;
- scuole pre-Remaster (abiurazione, ammaliamento) tradotte fedelmente.

## Note, non rilievi
- **Red Mantis** (l62 #77-79, 5 volte): resta in originale come organizzazione, «cospiratore dei Red Mantis».
  - In app le forme sono miste: «Mantide Rossa» 27 volte (talenti dell'archetipo, equipaggiamento, divinità), «Red Mantis» 15.
  - Con la stessa logica di Gray Gardener (tradotto perché l'app l'ha già in italiano), sarebbe «cospiratore / assassino della **Mantide Rossa**». È facoltativo; va bene anche lasciarlo, finché l'app resta mista.

## Non verificato
- `test:guardie` non l'ho eseguito. Il report del delegato dà verdi le guardie.
- La guardia della #500 l'ho riprodotta con le sue regex.
- Nessuna prova nel browser.
- Le circa 360 voci fuori dal campione le ho controllate solo con i pattern e gli script.

# Revisione #504: tranche 2, lotti l37-l39 dei testi delle creature (claude/tranche2-l37-l39)

SHA `a88a756e7`: commit `db0a80741` (testi) più il link della PR nel report. Il commit con la riga del glossario non era ancora arrivato.

Il diff contro `origin/lavoro/migliorie-6` tocca solo:
- 3 JSON nuovi (`creatures-tranche-texts/l37-l39.it.json`);
- il report.

`effectNamesIt.ts` non cambia.

La revisione è in sola lettura: `git show` e node sui JSON estratti in `r504/`, nello scratchpad.

- **Campione di fedeltà: 30 voci,** una ogni 16 per lotto, più le voci dei PNG titolati (l38 #62-64, #139-140; l39 #0-1, #35-36, #43, #96-97) e quelle segnalate dagli script.
- **Su tutte le voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - guardia della #500 con `r500/scan.mjs`;
  - luoghi, cercando le parole maiuscole uguali in inglese e in italiano;
  - nomi delle abilità in inglese;
  - rango, Purificare Afflizione, bleed (conteggio di «persistent»), Requisiti e Prerequisiti, Fetore, Luce del Guanto, Borsa Capiente, «status».

## Esito: 0 alte, 0 medie, 2 basse

## Rilievi

### B1: due «Conoscenza della X»: la guardia della #500 diventa rossa
- **l37 #81** (Cunning Capsize): «la CD di Conoscenza della Navigazione del pilota».
- **l38 #101** (Temporal Sense): «tirare Conoscenza della Dimensione del Tempo per l'iniziativa».

Dopo l'unione della #500, la guardia `creatureSkillNamesItScan` (regex `LORE`) li segnala. `l37` e `l38` non sono nell'elenco chiuso.

**Correzione:**
- «Conoscenza (Navigazione)»;
- «Conoscenza (Dimensione del Tempo)», la forma che la #500 usa in `lotto-1`.

### B2: l38 #119 (Shred Spell): «modificatore di Arcana»
Il testo dice «Usa il proprio modificatore di **Arcana** come modificatore di controbilanciamento». È il nome inglese dell'abilità, mentre il glossario (`GLOSSARIO-IT.md:108`) dice Arcana = Arcano.

**Correzione:** «modificatore di **Arcano**».

È l'unico nome di abilità rimasto in inglese nei tre lotti.

## Richieste del coordinatore: rispettate
- **PNG titolati, come ha deciso il coordinatore:**
  - **In originale:** «il King of Biting Ants» (l38 #139-143) e «la Red Queen» (l39 #96-97).
  - **Tradotti:** «il Capo Custode Mpondo» (l39 #0-1), «la Guardia Sciacallo» (l38 #62-64), «l'Aspetto della Fame / dell'Immortalità / degli Insetti» (l39 #35-57).
  - Sono coerenti in tutte le voci del campione.
- **Luoghi:** Faro di Vetro (l37 #2) va bene.
  - Restano invariati, come nomi propri: il Maelstrom (piano), Magaambya (scuola, organizzazione) e il Solar Jian II (un mezzo).
  - Le altre parole maiuscole sono divinità e PNG: Walkena, Desna, Pharasma, Magdh, Jatembe, Dwandek, Thasteron.
  - Nessun luogo inglese è rimasto nel testo italiano.
- **Rango:** tutti gli incantesimi dicono «rango» (l37 #3, #149, #167; l38 #31, #43, #89, #115; l39 #5, #83). Restano «livello» solo le creature (l37 #64, #86, #102, #121, #132).
- **Purificare Afflizione:** l37 #149.
- **Bleed:** in tutte le voci, «persistenti» in italiano corrisponde a «persistent» in inglese.
- **Etichette:** nessun «Requisito» e nessun «Prerequisites».
- **Altre forme cercate, nessuna presente:** nessun «Fetore», «Gauntlight», «Luce del Guanto», «bag of holding», «Borsa Conservante», «status».
- **Raggio di Gelo** (l37 #183) resta, come ha deciso il coordinatore.
  - **Nota:** la #502 (l36 #5) rende ray of frost con «Morso Gelido». Finché la questione non viene decisa nel giro dedicato, le due PR non coincidono.
- **Guardia della #500:** 0 Esibizione e 0 Intimidazione. Le «Conoscenza della X» sono B1.
- **Effetti:** 6 «Effetto: X» coincidono con il nome della capacità. Aura di Sfortuna, Maledizione del Veleno Funesto, Grido di Battaglia, Morsi dello Sciame e Interposizione il parser li conosce già, oppure non c'è una capacità con lo stesso nome.

## Campione: fedeltà
Le 30 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (3, 4,5, 6, 9 e 18 m).

Sono corretti anche:
- tiri salvezza «su …»;
- stadi delle afflizioni;
- condizioni maiuscole e accordate: Prono, Impreparate, Infiacchito, Paralizzata, Rallentato, Abbagliato;
- azioni: Fintare, Seguire Tracce, Intuire le Intenzioni, Lanciare un Incantesimo;
- «Danneggiato dal freddo … Antimagia del Golem».

## Non verificato
- Guardie e `test:guardie` non li ho eseguiti: mi baso sul report del delegato.
- La guardia della #500 l'ho riprodotta con le sue regex.
- La riga del glossario non era ancora sul branch.
- Nessuna prova nel browser.
- Le voci fuori dal campione le ho controllate solo con i pattern e gli script.

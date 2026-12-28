# Revisione #501: tranche 2, lotti l28-l30 dei testi delle creature (claude/tranche2-l28-l30)

Commit `932dfdaa0` (testi) e `f33a97837` (report). Sul branch c'è anche `4c590cf56` (glossario, con i nomi approvati dal coordinatore).

Il diff contro `origin/lavoro/migliorie-6` tocca:
- 3 JSON nuovi (`creatures-tranche-texts/l28-l30.it.json`, 146 + 145 + 167 = 458 voci);
- `effectNamesIt.ts`, con 1 voce;
- il glossario e il report.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r501/`, nello scratchpad.

- **Campione di fedeltà: 38 voci,** una ogni 12 per lotto, più le voci segnalate dagli script.
- **Su tutte le 458 voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - luoghi, cercando le parole maiuscole uguali in inglese e in italiano;
  - «N° livello / rango»;
  - Purificare Afflizione;
  - la regola del bleed (decisione del coordinatore: «persistenti» solo se l'inglese dice persistent);
  - le regex della guardia nuova della #500: 0 Esibizione, 0 Intimidazione, 0 «Conoscenza della X».

## Esito: 0 alte, 0 medie, 3 basse

## Rilievi

### B1: «Effetto: Fetore Xulgath» invece di «Effetto: Fetore» (5 voci)
- **Voci:** l28 #3, #59, #60; l29 #4; l30 #26. L'inglese è «Effect: Xulgath Stench».
- **Il resto dell'app usa «Effetto: Fetore»:** la base (2 volte), l10-l12, l13-l15, l16-l18, l19-l21, l22-l24 e l25-l27 (5 volte).
- **La #499 aggiunge `'Xulgath Stench': 'Fetore'`** a `effectNamesIt.ts`. Dopo l'unione, quindi, il parser dirà «Fetore» e le schede mostreranno due nomi per lo stesso effetto.

La guardia `creatureTextEffettiIt` non diventa rossa, perché controlla `includes` e «Effetto: Fetore Xulgath» contiene «Effetto: Fetore». La resa però è diversa.

**Correzione:** «Effetto: **Fetore**» nelle 5 voci.

### B2: bleed senza «persistent» reso «persistenti» (3 voci), contro la regola appena decisa
- **l29 #11** (Burrowing Agony): inglese «2d4 bleed», italiano «2d4 danni persistenti da sanguinamento».
- **l29 #15 e #63** (Remove Face): inglese «4d6 bleed», italiano «4d6 danni persistenti da sanguinamento».

**Correzione:** «danni da sanguinamento» nelle 3 voci.

Le altre voci con il sanguinamento seguono già l'inglese: l28 #106, l30 #25 e l30 #164 hanno «persistent», mentre l30 #153 e #160 non lo hanno.

### B3: l30, «Requisito» invece di «Requisiti» (3 voci)
- **Voci:** l30 #34 (Drink Blood), #116 (Berserk Slam), #158 (Twin Takedown). L'inglese dice «Requirement» al singolare.
- **Precedenti:** l'etichetta è «Requisiti» 572 volte nei testi delle creature in app (2 volte «Requisito») e 47 volte in questa PR.

**Correzione:** «Requisiti».

## Richieste del coordinatore: rispettate
- **Luoghi:** sono tradotti tutti e 3, cioè Sala della Pietra di Luna (l28 #53, #55), Deserto Nero (l29 #103) e Catacombe (l30 #149). Golem alchemico delle Terre Oscure segue il glossario.
  - Restano in originale, giustamente: Escadar (città, una parola), Swardlands («è nelle Swardlands», `GLOSSARIO-IT.md:254`), le organizzazioni (Copper Hand, Skinsaw, Celestial Menagerie, Raptor Guard), i PNG e le divinità (Shelyn).
  - Nessun luogo inglese è rimasto nel testo italiano.
- **Rango:** tutti gli incantesimi dicono «rango»: l28 #82 e #110, l29 #101, #110, #111, #119, #120, #122, #123 e #129, l30 #1 e #67.
  - Restano «livello» solo i livelli delle creature (l28 #28 e #85, l29 #56, l30 #142) e la fonte di l29 #65, che sono giusti.
  - Resta anche l29 #24 «Dissolvi Magia (livello 15, CD 36)», già dichiarato nel report.
- **Purificare Afflizione:** l28 #103 e l29 #12. Nessuna «Rimuovere Maledizione».
- **`effectNamesIt.ts`, «Harrowing Misfortune» = «Sventura Straziante»:** è giusta.
  - Coincide con il nome della capacità in `lotto-2.it.json:1692`.
  - Senza questa voce il parser avrebbe preso il prefisso «Harrowing» = «Strazio» (`spells.it.json:747`).
- **Altri effetti:** 13 «Effetto: X» coincidono con il nome della capacità. Gli altri (Maledizione del Gatto Nero, Lamento Tormentante, Favore della Fortuna, Prosciugare la Vita, Furia, Vigore Rinnovato) il parser li conosce già, oppure non c'è una capacità con lo stesso nome. Resta il caso B1.
- **Glossario:** 0 Esibizione, 0 Intimidazione, 0 «Parata con lo Scudo» nella prosa.
  - «Parata Aggressiva» e «Parata con lo Scudo» sono i nameIt fuori lotto, già dichiarati.
  - Falsi positivi:
    - Fiala di Gelo, il nome dell'oggetto;
    - «focus da incantatore», il nome dell'oggetto focus;
    - «Prone» e «Prono», che sono aggettivi italiani accordati;
    - Charm = «Ammaliamento», che è il nome dell'incantesimo in `spells.it.json:238`.

## Campione: fedeltà
Le 38 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (18, 9, 4,5 e 3 m; 10 piedi cubi = 0,3 metri cubi).

Sono corretti anche:
- tiri salvezza «su …»;
- condizioni maiuscole e accordate: Affaticato, Privo di Sensi, Afferrata, Morente, Maldestro, Impreparato, Rallentata, Spaventata, Nauseata, Condannata, Confusa, Occultate;
- stadi delle afflizioni, «che ha attivato l'innesco», «Nota degli sviluppatori».

I nomi approvati sono usati in modo coerente: babau, schermagliatore xulgath, furibondo viscerale, macellaio senza volto, melma di sego, aquila gigante, zombie ofalth.

## Non verificato
- Guardie e `test:guardie` non li ho eseguiti: il report del delegato li dà verdi (566 s, più 6 guardie dopo le correzioni di rango).
- Nessuna prova nel browser.
- Le circa 420 voci fuori dal campione le ho controllate solo con i pattern e gli script.

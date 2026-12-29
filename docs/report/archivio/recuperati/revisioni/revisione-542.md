# Revisione #542: testi delle creature, sotto-lotto 2a

Commit `3a07e4621` (testa), base `fc9f38cc0`, sopra `75a0f4a57` (divisione già rivista in #541). 149 descrizioni in `n2a-01…04`, 0 vuote.

La revisione è in sola lettura. Ho usato:
- `r535/chkLot.cjs` su tutte le 149 voci, con gli stessi controlli di #541 e #543;
- un **campione di 25 voci** sparse, letto per intero inglese contro italiano;
- `r535/terms.cjs` (piani e termini, confronto con 1a e 1b);
- `r535/shared.cjs` (paragrafi di famiglia condivisi con 1a, 1b e `d01`);
- `r535/keptNames.cjs` e `names542.cjs` (nomi delle tabelle `creature-names` di `lavoro/migliorie-6`, dopo #539).

## Esito: 0 alte, 2 medie, 3 basse

## Controlli
- **Misure:** convertite bene, per esempio augure 1 foot / 30 pounds → 30 cm / 15 kg e serpenti dei ratti 10 feet → 3 m. Le «misure» trovate sono idiomi.
- **Controlli automatici:**
  - 0 «di Tempra / Riflessi / Volontà»;
  - 0 violazioni di `glossario-vietati`;
  - 0 termini pre-Remaster («Eterni sfavoriti» traduce *underdogs*);
  - i nomi di incantesimo in minuscolo segnalati sono prosa.
- **Termini:**
  - Cielo, Inferno, Fratture Esterne, Terre Oscure, Oltretomba, Ossario, Maelstrom e Piano dell'X sono come in 1b;
  - Dominio della Fiamma va bene.
- **Nomi:** nel campione seguono le tabelle:
  - Testa Mozzata, Inserviente Bambola, Augure, Idromante Ondina, Saggio Nato dai Jotun, Sussurratore della Soffitta, Sciame di Serpenti dei Ratti;
  - Shade e Soulrider restano in originale, come in tabella.
- **Campione di 25 voci:** traduzione fedele e scorrevole, registro conservato, nessun errore di senso. I 24 shade hanno il paragrafo comune identico in tutte le voci.

## Rilievi

### M1: Great Beyond = «Grande Oltre» contro «Grande Aldilà»
- **Dove:** 44 occorrenze in 22 voci di `n2a-01…04`, soprattutto nei paragrafi degli shade e degli psicopompi.
- **Perché:** l'app usa già «Grande Aldilà» in 8 punti, e anche 1a e 1b usano «Grande Aldilà». Il GM legge due nomi per lo stesso cosmo.
- **Correzione:**
  - sostituire «Grande Oltre» con «Grande Aldilà» in tutto 2a;
  - aggiungere una regola a `glossario-vietati`: «Grande Oltre» vietato, resa «Grande Aldilà»;
  - scrivere Great Beyond = Grande Aldilà nella riga «Nomi propri» del glossario.

### M2: nomi di creatura nella prosa diversi dalle tabelle
| Voce | Nella prosa | In tabella | Correzione |
|---|---|---|---|
| `deep-one-hybrid` e famiglia dei deep one | «abitanti del profondo» | «Abitatore del Profondo» | «abitatori del profondo» |
| `lovelorn` | «lovelorn», inglese | «Cuorinfranto» | «cuorinfranto» / «cuorinfranti» |
| `nightgaunt` | «nightgaunt», inglese | «Magro Notturno» | «magro notturno» / «magri notturni» |
| `compsognathus-swarm` | «compsognathus» | «Compsognato» | «compsognati» |

- **Perché:** la regola 2 del manuale chiede il tipo della creatura in minuscolo, con la stessa resa della tabella.
- **Nota:** `d01` usa già «compsognato» nella voce del compsognathus.

### B1: Material Plane reso in due modi
- **Dove:**
  - «Piano Materiale» compare 6 volte, in `doru`, `esipil`, `aghash` e `nucol`;
  - `hellbound-attorney` e le altre voci (*Universe*) usano «Universo».
- **Perché:**
  - nel Remaster il Material Plane si chiama Universe, e il glossario dà Universe = Universo;
  - il testo inglese però dice proprio «Material Plane», e l'app ha 41 «Piano Materiale» già in uso.
- **Correzione:** nessuna correzione obbligata. Va solo deciso:
  - o si lascia la resa letterale;
  - o si uniforma a «Universo».

  Il coordinatore la scrive nel DA DIRE.

### B2: esobok, paragrafo di famiglia diverso da nosoi (1a) e vanth (1b), regola 9
- **Dove:** `esobok` condivide con `nosoi` (1a) e `vanth` (1b) il paragrafo degli psicopompi, ma le frasi italiane sono diverse.
- **Correzione:**
  - copiare la resa della voce già unita, dopo l'unione di #541;
  - lo stesso problema è in #541 M3 e #543 M1, e la guardia proposta lì lo coprirebbe.

### B3: concordanza in `undine-hydromancer`
- **Dove:** «Questi discendenti planari sono spesso atletiche e snelle».
- **Correzione:** «Queste discendenti planari sono spesso atletiche e snelle», oppure il maschile per tutto.
- **Nota:** «geniekin» resta in inglese (anche in `suli-dune-dancer`). L'app non ha una resa, quindi va bene finché non si decide. Lo segnalo per il DA DIRE.

## Coerenza fra i tre sotto-lotti
| Termine | 1a | 1b | 2a |
|---|---|---|---|
| Heaven | «Paradiso» in zoaem (#541 M2) | Cielo | Cielo |
| Great Beyond | Grande Aldilà | Grande Aldilà | «Grande Oltre» (M1) |
| Rampage | «scorribande» | «scorrerie» | — |

Vedi #543 M1 per rampage. Gli altri termini (Inferno, Fratture Esterne, Terre Oscure, Oltretomba, Ossario) sono uguali nei tre sotto-lotti.

## Comandi eseguiti
Leggono soltanto:
- `git log` e `git diff --stat` dell'intervallo;
- `node r535/chkLot.cjs <repo> 3a07e4621 2a [--sample 25]`;
- `terms.cjs`, `shared.cjs`, `keptNames.cjs`, `names542.cjs`;
- grep su `translations.ts` e sul glossario.

## Non verificato
- Nessun test eseguito: il delegato riporta i test del manuale e `test:guardie` verdi.
- Ho letto per intero 25 voci su 149. Le altre le ho controllate con le scansioni.
- Nessuna prova nel browser.

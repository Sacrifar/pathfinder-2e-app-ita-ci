# Revisione #544: testi delle creature, sotto-lotto 1c (claude/testi-creature-1c)

Commit `af38b039f` (testa), base `fc9f38cc0`.

Sopra `75a0f4a57` ci sono 6 commit:
- 207 descrizioni in `n1c-01…04`;
- 1 testo di capacità in `creatures-tranche-texts/n1c-01` (Pwnco);
- il report `testi-creature-1c.md`;
- le correzioni alle guardie: Intrattenere, controbilanciamento, necromante, Cielo.

La revisione è in sola lettura. Ho usato:
- `r535/chkLot.cjs` su tutte le 208 voci, con gli stessi controlli di #541, #543 e #542;
- un **campione di 25 voci** sparse, letto per intero inglese contro italiano;
- `terms.cjs` e `shared.cjs`, per confrontarlo con 1a, 1b, 2a e i file `d…`;
- `keptNames.cjs` e `names542.cjs`, per confrontare i nomi con le tabelle `creature-names`;
- `git grep` delle rese del DA DIRE nell'app, nel glossario, in `translations.ts` e `deityTranslations.ts`.

## Esito: 0 alte, 1 media, 3 basse

## Controlli
- **Misure:** convertite bene. Esempi:
  - gigante del gelo 15 ft / 2.800 lb → 4,5 m / 1.400 kg;
  - gigante del fuoco 14 ft / 7.000 lb → 4,2 m / 3.500 kg;
  - quetz coatl 10-20 ft / 15 ft → 3-6 m / 4,5 m;
  - vilderavn 6-8 ft → 1,8-2,4 m;
  - keketar 18 ft / 1.500 lb → 5,4 m / 750 kg;
  - 20 miles → 30 km.
  
  Le «misure» trovate sono idiomi («mettere piede», «lenti di piedi»). Le «cifre mancanti» sono separatori delle migliaia spezzati dallo script.
- **Altri controlli automatici:**
  - 0 «di Tempra / Riflessi / Volontà», 0 violazioni di `glossario-vietati`;
  - «Piano Astrale» va bene, il piano esiste nel Remaster;
  - i due «incantesimi» in minuscolo sono prosa: «sangue nell'acqua», «passaggio sicuro».
- **Termini già decisi:**

  | Termine | In 1c |
  |---|---|
  | Heaven = Cielo | 16, nessun «Paradiso» |
  | Great Beyond = Grande Aldilà | 2 |
  | Dominion of the Black = Dominio del Nero | 5 |
  | Universe = Universo | 10 |
  | «Grande Oltre» | 0 |
  | «geniekin» | 0 |
  | «scorrerie» / «scorribande» | 0 |

  Fratture Esterne, Terre Oscure, Oltretomba, Ossario, Primo Mondo e Piano dell'X sono come negli altri sotto-lotti.
- **Nomi:** seguono le tabelle, comprese le unità di truppa:
  - Stormo di Drake, Squadriglia di Gargoyle, Banda di Predoni Orchi, Legione di Vordine, Pozza di Melma Omox;
  - Tartaruga Drago, Fiore Lunare di Verdure, Maghi del Sole-Tempesta, Agente sul Campo dei Pathfinder.
  
  I nomi senza voce in tabella (draghi giovani nuovi, geni, demoni, qlippoth, PNG) sono invariati, come dice il report.
- **Campione di 25 voci:** traduzione fedele e scorrevole, nessun errore di senso, registro e paragrafi conservati.
- **Paragrafi di famiglia** (contati, come chiesto, ma non trattati come rilievi):
  - 1a/1c: 37 coppie su 37 diverse;
  - 1b/1c: 133 su 133;
  - 1c/2a: 4 su 4;
  - 1c/`d01`: 4 su 4 (brontosaurus e tyrannosaurus contro deinonychus e compsognathus). `d01` è già unito, quindi lo strumento di #541 li deve allineare a `d01` e non a 1c.

## Rese del DA DIRE

| Proposta | Esito | Dove è già in uso |
|---|---|---|
| Cavalieri dell'Apocalisse (Caronte, il Cavaliere della Morte) | OK | `translations.ts` ('Apocalypse Riders'), `deityTranslations`, `oracle.ts` |
| la Fossa | OK | `t06` (segugi infernali «dalla Fossa») |
| **Primogeniti (the Eldest)** | **no, vedi M1** | `deityTranslations.ts:63` `'Eldest': 'Eldest'`; `feats.it.json` «l'Eldest noto come il Signore dei Crocevia» |
| Oratori delle Profondità | OK, resa nuova | — |
| Seguaci del Fato | OK | `i18n/deities/240-319` |
| Laghetto Devastato | OK, resa nuova | — |
| gabbia d'anima | OK | — |
| Monade | OK | `oracle.ts` |
| Alta Madre dell'Orologeria / Signora di Bronzo | OK, rese nuove | — |
| Recuperatori Cremisi | OK | `translations.ts` ('Crimson Reclaimers') |
| Bassi Azlanti | OK | `ancestryDescriptionsIt.ts` |
| Ordine della Catena dei Cavalieri Infernali | OK | `classFeatureNamesIt.ts` ('Order of the Chain' = Ordine della Catena) |
| batuffolo di polvere | OK | «Sciame di Batuffoli di Polvere» in `creatures-summon.json` |
| Pwnco in originale | OK | — |

## Rilievi

### M1: the Eldest = «Primogeniti» contro «Eldest» già in uso
- **Dove:**
  - `n1c-02` `gimmerling` («i semidei noti come i Primogeniti»);
  - `n1c-03` `norn`: «Primogeniti del Primo Mondo», «Magdh la Triplice, la Primogenita trina», «gli altri Primogeniti».
- **Perché:** l'app lascia Eldest in originale.
  - `deityTranslations.ts:63` ha `'Eldest': 'Eldest'`;
  - `feats.it.json` dice «l'Eldest noto come il Signore dei Crocevia»;
  - una nota dei nomi delle tranche dice «Eldest resta Eldest».
  
  Con «Primogeniti», nell'app il GM trova due nomi per gli stessi semidei del Primo Mondo. «Primogenito» compare già nell'app con un altro senso, il figlio primogenito (talento «Negare l'Inseguimento del Primogenito», patto della megera).
- **Correzione:** «gli Eldest», «l'Eldest trina» e «gli altri Eldest», in gimmerling e norn, togliendo la riga dal DA DIRE. In alternativa, se si preferisce tradurlo, va cambiato anche `deityTranslations` e il talento. Consiglio la prima strada: è una sola modifica, nel lotto.

### B1: «Piano Materiale» in `pairaka-one-shot-4`
- **Dove:** `n1c-04`, «geni… che muoiono sul Piano Materiale».
- **Correzione:** «nell'Universo», per la decisione Material Plane = Universo. È l'unica occorrenza nel 1c.

### B2: nomi nella prosa diversi dalle tabelle
- **Dove e correzione:**
  - `frost-giant`: «costringe i witchwarg» → «i warg stregati», come in tabella (Warg Stregato);
  - `vilm`: «Variante di jinkin ripclaw» → «jinkin squarciartigli» (tabella: Jinkin Squarciartigli). Il report dice che resta in originale «come nel glossario», ma la tabella del lotto lo traduce;
  - `xulgath-army`: «quando si radunano in un esercito» va bene come prosa. Volendo, «in un'armata» richiama il nome «Armata Xulgath».

### B3: inglese residuo in `tempest-sun-mage`
- **Dove:** «Questa intelligence magica spesso permette loro di prevedere…».
- **Correzione:** «Queste informazioni ottenute con la magia…» oppure «Questa rete di informatori magici…».

## Fuori lista (non di questa PR)
- Il delegato fa notare che `docs/GLOSSARIO-IT.md` ha alla riga 255 «Heaven = Cielo», mentre una riga successiva (circa 406) dice «Paradiso (Heaven, Angel Eidolon)». Le due righe si contraddicono e vanno allineate in un lotto di documentazione.
- La lezione di vitest isolata riportata dal delegato (`--poolOptions.forks.minForks=1` insieme a `maxForks=2`) va scritta dal coordinatore.

## Comandi eseguiti
Leggono soltanto:
- `git log` e `git diff --stat` dell'intervallo;
- `node r535/chkLot.cjs <repo> af38b039f 1c [--sample 25]`;
- `showLot.cjs`, `terms.cjs`, `keptNames.cjs`, `shared.cjs`, `names542.cjs`;
- `git grep` delle rese.

## Non verificato
- Nessun test eseguito. Il delegato riporta verdi `test:guardie` (rosso solo `loadSites`, risolto in #541) e i test del manuale.
- Ho letto per intero 25 voci su 208. Le altre le ho controllate con le scansioni.
- Non ho cercato nei manuali le rese nuove (Oratori delle Profondità, Laghetto Devastato, Alta Madre dell'Orologeria): non esiste una versione italiana ufficiale.
- Nessuna prova nel browser.
